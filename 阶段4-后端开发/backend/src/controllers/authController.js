const User = require('../models/User');
const jwt = require('jsonwebtoken');

// 生成JWT Token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'secret_key_fallback_do_not_use_in_production', {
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
            error: error.message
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
            error: error.message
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

        const axios = require('axios');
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
                email: `wx_${openid.substring(0, 10)}@wechat.placeholder`, // 占位邮箱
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
            error: error.message
        });
    }
};

/**
 * 获取当前用户信息
 * @route GET /api/auth/me
 */
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        res.json({
            success: true,
            data: user
        });
    } catch (error) {
        console.error('获取用户信息失败:', error);
        res.status(500).json({
            success: false,
            message: '获取用户信息失败'
        });
    }
};

/**
 * 更新用户个人资料
 * @route PUT /api/auth/profile
 */
exports.updateProfile = async (req, res) => {
    try {
        const { username, profile } = req.body;
        const userId = req.user.id;

        // 检查用户名是否被其他用户占用
        if (username) {
            const existingUser = await User.findOne({ username, _id: { $ne: userId } });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: '用户名已被占用'
                });
            }
        }

        // 构建更新数据
        const updateData = {};
        if (username) updateData.username = username;
        if (req.body.constitution !== undefined) {
            updateData.constitution = req.body.constitution;
        }
        if (profile) {
            updateData.profile = {
                avatar: profile.avatar || '/avatars/default.jpg'
            };

            // 只有当 gender 有值时才更新，避免空字符串导致枚举验证失败
            if (profile.gender) {
                updateData.profile.gender = profile.gender;
            }

            // 只有当 age 有值时才更新，避免空字符串被转为 0 导致验证失败 (min: 1)
            if (profile.age) {
                updateData.profile.age = profile.age;
            }
        }

        const user = await User.findByIdAndUpdate(
            userId,
            { $set: updateData },
            { new: true, runValidators: true }
        );

        res.json({
            success: true,
            message: '个人资料更新成功',
            user: {
                id: user._id,
                username: user.username,
                phone: user.phone,
                email: user.email,
                constitution: user.constitution,
                role: user.role,
                profile: user.profile
            }
        });
    } catch (error) {
        console.error('更新个人资料失败:', error);
        res.status(500).json({
            success: false,
            message: '更新个人资料失败',
            error: error.message
        });
    }
};

/**
 * 获取用户统计数据
 * @route GET /api/auth/stats
 */
exports.getStats = async (req, res) => {
    try {
        const userId = req.user.id;
        const Recommendation = require('../models/Recommendation');

        // 获取诊断记录数
        const diagnosisCount = await Recommendation.countDocuments({ userId });

        // 获取用户收藏数
        const user = await User.findById(userId);
        const favoriteCount = user.favorites ? user.favorites.length : 0;

        res.json({
            success: true,
            data: {
                diagnosisCount,
                favoriteCount
            }
        });
    } catch (error) {
        console.error('获取用户统计数据失败:', error);
        res.status(500).json({
            success: false,
            message: '获取统计数据失败'
        });
    }
};

/**
 * 修改密码
 * @route PUT /api/auth/change-password
 */
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.id;

        // 验证输入
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: '请提供当前密码和新密码'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: '新密码至少需要6个字符'
            });
        }

        // 查找用户并包含密码字段
        const user = await User.findById(userId).select('+password');

        if (!user || !user.password) {
            return res.status(400).json({
                success: false,
                message: '该账户无法修改密码（可能是微信登录账户）'
            });
        }

        // 验证当前密码
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: '当前密码错误'
            });
        }

        // 检查新密码是否与当前密码相同
        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: '新密码不能与当前密码相同'
            });
        }

        // 更新密码
        user.password = newPassword;
        await user.save();

        res.json({
            success: true,
            message: '密码修改成功，请重新登录'
        });
    } catch (error) {
        console.error('修改密码失败:', error);
        res.status(500).json({
            success: false,
            message: '修改密码失败',
            error: error.message
        });
    }
};

/**
 * 切换收藏状态 (添加/取消收藏)
 * @route PUT /api/auth/favorites/:id
 */
exports.toggleFavorite = async (req, res) => {
    try {
        const userId = req.user.id;
        const prescriptionId = req.params.id;

        const user = await User.findById(userId);

        // 检查是否已收藏
        const isFavorited = user.favorites.includes(prescriptionId);

        let updatedUser;
        if (isFavorited) {
            // 取消收藏
            updatedUser = await User.findByIdAndUpdate(
                userId,
                { $pull: { favorites: prescriptionId } },
                { new: true }
            );
        } else {
            // 添加收藏
            updatedUser = await User.findByIdAndUpdate(
                userId,
                { $addToSet: { favorites: prescriptionId } },
                { new: true }
            );
        }

        res.json({
            success: true,
            isFavorited: !isFavorited,
            favorites: updatedUser.favorites
        });
    } catch (error) {
        console.error('切换收藏状态失败:', error);
        res.status(500).json({
            success: false,
            message: '操作失败'
        });
    }
};

/**
 * 获取登录历史记录
 * @route GET /api/auth/login-history
 */
exports.getLoginHistory = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('loginHistory');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        res.json({
            success: true,
            data: user.loginHistory.reverse() // 最新的在前面
        });
    } catch (error) {
        console.error('获取登录历史失败:', error);
        res.status(500).json({
            success: false,
            message: '获取登录历史失败'
        });
    }
};
