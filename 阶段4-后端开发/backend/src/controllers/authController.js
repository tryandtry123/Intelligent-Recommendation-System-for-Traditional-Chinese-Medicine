const User = require('../models/User');
const jwt = require('jsonwebtoken');
const axios = require('axios');

// 生成JWT Token
const generateToken = (id) => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET 环境变量未设置，服务无法安全运行');
    }
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d'
    });
};

/**
 * 用户注册（支持手机号或邮箱注册）
 * @route POST /api/auth/register
 */
exports.register = async (req, res) => {
    try {
        const { username, phone, email, password } = req.body;

        // 验证：必须提供手机号或邮箱其中之一
        if (!phone && !email) {
            return res.status(400).json({
                success: false,
                message: '请提供手机号或邮箱'
            });
        }

        // 验证手机号格式（如果提供）
        if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: '请输入有效的手机号码'
            });
        }

        // 验证邮箱格式（如果提供）
        if (email && !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: '请输入有效的邮箱地址'
            });
        }

        // 构建查询条件检查用户是否已存在
        const queryConditions = [{ username }];
        if (phone) queryConditions.push({ phone });
        if (email) queryConditions.push({ email });

        const userExists = await User.findOne({ $or: queryConditions });
        if (userExists) {
            let message = '用户名已存在';
            if (phone && userExists.phone === phone) message = '手机号已被注册';
            if (email && userExists.email === email) message = '邮箱已被注册';
            if (userExists.username === username) message = '用户名已存在';

            return res.status(400).json({
                success: false,
                message
            });
        }

        // 创建新用户
        const userData = { username, password };
        if (phone) userData.phone = phone;
        if (email) userData.email = email;

        const user = await User.create(userData);

        // 返回Token和用户信息
        res.status(201).json({
            success: true,
            token: generateToken(user._id),
            user: {
                id: user._id,
                username: user.username,
                phone: user.phone,
                email: user.email,
                constitution: user.constitution,
                role: user.role
            }
        });
    } catch (error) {
        console.error('注册失败:', error);
        res.status(500).json({
            success: false,
            message: '注册失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};


/**
 * 用户登录（手机号登录）
 * @route POST /api/auth/login
 */
exports.login = async (req, res) => {
    try {
        const { phone, email, password, account } = req.body;

        // 兼容前端传入的字段名：account (通用), phone (旧版), email (旧版)
        const loginIdentifier = account || phone || email;

        // 验证账号和密码是否提供
        if (!loginIdentifier || !password) {
            return res.status(400).json({
                success: false,
                message: '请提供账号（手机号/邮箱）和密码'
            });
        }

        // 查找用户 (支持手机号或邮箱)
        const user = await User.findOne({
            $or: [
                { phone: loginIdentifier },
                { email: loginIdentifier }
            ]
        }).select('+password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: '账号或密码错误'
            });
        }

        // 验证密码
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: '手机号或密码错误'
            });
        }

        // 记录登录历史
        const loginInfo = {
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.headers['user-agent'],
            timestamp: new Date()
        };

        // 更新用户登录信息 (只保留最近 10 条记录)
        await User.findByIdAndUpdate(user._id, {
            $set: { lastLoginAt: new Date() },
            $push: {
                loginHistory: {
                    $each: [loginInfo],
                    $slice: -10
                }
            }
        });

        // 登录成功，返回Token
        res.json({
            success: true,
            token: generateToken(user._id),
            user: {
                id: user._id,
                username: user.username,
                phone: user.phone,
                constitution: user.constitution,
                role: user.role,
                profile: user.profile
            }
        });
    } catch (error) {
        console.error('登录失败:', error);
        res.status(500).json({
            success: false,
            message: '登录失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 微信公众号网页授权登录
 * @route POST /api/auth/wechat
 * 
 * 流程：
 * 1. 接收前端传来的授权码 code
 * 2. 用 code 换取 access_token 和 openid
 * 3. 用 access_token 获取用户信息（昵称、头像）
 * 4. 根据 openid 查找或创建用户
 * 5. 生成 JWT 返回给前端
 */
exports.wechatLogin = async (req, res) => {
    try {
        const { code } = req.body;

        if (!code) {
            return res.status(400).json({
                success: false,
                message: '缺少授权码 code'
            });
        }

        const appId = process.env.WECHAT_APPID;
        const appSecret = process.env.WECHAT_APPSECRET;

        if (!appId || !appSecret) {
            console.error('微信配置缺失: WECHAT_APPID 或 WECHAT_APPSECRET 未设置');
            return res.status(500).json({
                success: false,
                message: '服务器微信配置错误'
            });
        }

        // 第一步：用 code 换取 access_token
        const tokenUrl = `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${appId}&secret=${appSecret}&code=${code}&grant_type=authorization_code`;

        const tokenResponse = await axios.get(tokenUrl);
        const tokenData = tokenResponse.data;

        if (tokenData.errcode) {
            console.error('微信换取token失败:', tokenData);
            return res.status(400).json({
                success: false,
                message: '微信授权失败',
                error: tokenData.errmsg
            });
        }

        const { access_token, openid, unionid } = tokenData;

        // 第二步：用 access_token 获取用户信息
        const userInfoUrl = `https://api.weixin.qq.com/sns/userinfo?access_token=${access_token}&openid=${openid}&lang=zh_CN`;
        const userInfoResponse = await axios.get(userInfoUrl);
        const wechatUser = userInfoResponse.data;

        if (wechatUser.errcode) {
            console.error('获取微信用户信息失败:', wechatUser);
            return res.status(400).json({
                success: false,
                message: '获取微信用户信息失败',
                error: wechatUser.errmsg
            });
        }

        // 第三步：查找或创建用户
        let user = await User.findOne({ wechatOpenId: openid });

        if (!user) {
            // 新用户，创建账户
            // 生成唯一用户名（微信昵称可能重复）
            const baseUsername = wechatUser.nickname || '微信用户';
            let username = baseUsername;
            let counter = 1;

            // 确保用户名唯一
            while (await User.findOne({ username })) {
                username = `${baseUsername}_${counter}`;
                counter++;
            }

            user = await User.create({
                wechatOpenId: openid,
                wechatUnionId: unionid || null,
                username: username,
                profile: {
                    avatar: wechatUser.headimgurl || '/avatars/default.jpg',
                    gender: wechatUser.sex === 1 ? '男' : wechatUser.sex === 2 ? '女' : undefined
                }
            });

            console.log('微信新用户注册成功:', user.username);
        } else {
            // 老用户，更新头像和昵称（可选）
            if (wechatUser.headimgurl && user.profile?.avatar === '/avatars/default.jpg') {
                user.profile.avatar = wechatUser.headimgurl;
                await user.save();
            }
            console.log('微信用户登录:', user.username);
        }

        // 记录登录历史
        const loginInfo = {
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.headers['user-agent'],
            timestamp: new Date()
        };

        await User.findByIdAndUpdate(user._id, {
            $set: { lastLoginAt: new Date() },
            $push: {
                loginHistory: {
                    $each: [loginInfo],
                    $slice: -10
                }
            }
        });

        // 第四步：生成 JWT Token 并返回
        res.json({
            success: true,
            token: generateToken(user._id),
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                constitution: user.constitution,
                role: user.role,
                profile: user.profile,
                isWechatUser: true
            }
        });
    } catch (error) {
        console.error('微信登录失败:', error);
        res.status(500).json({
            success: false,
            message: '微信登录失败',
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

