/**
 * 身份认证控制器 (Authentication Controller)
 * 
 * 职责描述：
 * 该模块是全系统的流量入口，负责所有与用户身份识别相关的逻辑。
 * 包含基础的手机/邮箱注册登录，以及复杂的微信 OAuth2.0 授权流程。
 */
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const axios = require('axios');

/**
 * 内部辅助函数：生成 JWT Token
 * @param {string} id - 用户唯一识别 ID
 */
const generateToken = (id) => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET 环境变量未设置，服务无法安全运行');
    }
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d' // Token 有效期设为 30 天，兼顾易用性
    });
};

/**
 * 用户注册
 * 支持手机号或邮箱注册，逻辑：校验格式 -> 防重检查 -> 密码哈希存储 -> 返回 Token
 * @route POST /api/auth/register
 */
exports.register = async (req, res) => {
    try {
        const { username, phone, email, password } = req.body;

        // 1. 业务校验：必须提供手机号或邮箱其中之一
        if (!phone && !email) {
            return res.status(400).json({
                success: false,
                message: '请提供手机号或邮箱'
            });
        }

        // 2. 格式校验：使用正则确保输入质量
        if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: '请输入有效的手机号码'
            });
        }

        if (email && !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: '请输入有效的邮箱地址'
            });
        }

        // 3. 冲突检查：构建多字段 OR 查询，确保唯一性凭证不重复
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

        // 4. 用户创建
        const userData = { username, password };
        if (phone) userData.phone = phone;
        if (email) userData.email = email;

        const user = await User.create(userData);

        // 5. 自动登录：注册成功后直接签发访问令
        res.status(201).json({
            success: true,
            token: generateToken(user._id),
            user: {
                id: user._id,
                username: user.username,
                phone: user.phone,
                email: user.email,
                constitution: user.constitution,
                role: user.role,
                healthProfile: user.healthProfile || {}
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
 * 用户常规登录 (凭证校验)
 * 逻辑：查找用户 -> 验证密码 -> 审计登录历史 -> 签发令牌
 * @route POST /api/auth/login
 */
exports.login = async (req, res) => {
    try {
        const { phone, email, password, account } = req.body;

        // 1. 兼容性处理：支持 account/phone/email 多种命名字段，提升前端接入灵活性
        const loginIdentifier = account || phone || email;

        if (!loginIdentifier || !password) {
            return res.status(400).json({
                success: false,
                message: '请提供账号（手机号/邮箱）和密码'
            });
        }

        // 2. 检索用户：包含密码字段以供对比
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

        // 3. 密码验证：利用模型中的 comparePassword 进行哈希对比
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: '手机号或密码错误'
            });
        }

        // 4. 登录审计：记录关键的登录指标
        const loginInfo = {
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.headers['user-agent'],
            timestamp: new Date()
        };

        // 5. 原子级更新：利用 $slice 维护最近 10 条历史，防止数据爆炸
        await User.findByIdAndUpdate(user._id, {
            $set: { lastLoginAt: new Date() },
            $push: {
                loginHistory: {
                    $each: [loginInfo],
                    $slice: -10
                }
            }
        });

        res.json({
            success: true,
            token: generateToken(user._id),
            user: {
                id: user._id,
                username: user.username,
                phone: user.phone,
                constitution: user.constitution,
                role: user.role,
                profile: user.profile,
                healthProfile: user.healthProfile || {}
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
 * 
 * 核心流程解析：
 * Step 1: 换取 Token —— 用前端提供的 code 向微信服务器换取 OpenID 和网页令牌。
 * Step 2: 获取资料 —— 利用令牌获取微信昵称和头像。
 * Step 3: 静默注册 —— 根据 OpenID 判定用户：新用户自动创建，老用户更新资料。
 * Step 4: 登录签发 —— 为微信用户创建本地会话令牌。
 * 
 * @route POST /api/auth/wechat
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

        // 安全审计：确保环境变量配置正确
        if (!appId || !appSecret) {
            console.error('微信配置缺失: WECHAT_APPID 或 WECHAT_APPSECRET 未设置');
            return res.status(500).json({
                success: false,
                message: '服务器微信配置错误'
            });
        }

        // 第一步：用临时 code 换取 access_token (微信服务端校验)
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

        // 第二步：用 access_token 获取用户在微信中的公开信息（昵称、头像）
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

        // 第三步：根据 OpenID 寻找本系统的本地账户
        let user = await User.findOne({ wechatOpenId: openid });

        if (!user) {
            // [新用户注册流]：自动生成本系统账号
            const baseUsername = wechatUser.nickname || '微信用户';
            let username = baseUsername;
            let counter = 1;

            // 循环冲突检查：若昵称已被占用，则加后缀重试
            while (await User.findOne({ username })) {
                username = `${baseUsername}_${counter}`;
                counter++;
            }

            user = await User.create({
                wechatOpenId: openid,
                wechatUnionId: unionid || null, // UnionID 用于跨平台（APP/小程序）识别
                username: username,
                profile: {
                    avatar: wechatUser.headimgurl || '/avatars/default.jpg',
                    gender: wechatUser.sex === 1 ? '男' : wechatUser.sex === 2 ? '女' : undefined
                }
            });

            console.log('微信新用户注册成功:', user.username);
        } else {
            // [老用户登录流]：更新最新头像
            if (wechatUser.headimgurl && user.profile?.avatar === '/avatars/default.jpg') {
                user.profile.avatar = wechatUser.headimgurl;
                await user.save();
            }
            console.log('微信用户登录:', user.username);
        }

        // 第四步：记录审计历史 + 返回 JWT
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
                healthProfile: user.healthProfile || {},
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

