const User = require('../models/User');
const jwt = require('jsonwebtoken');

// 生成JWT Token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'secret_key_fallback_do_not_use_in_production', {
        expiresIn: '30d'
    });
};

/**
 * 用户注册
 * @route POST /api/auth/register
 */
exports.register = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // 检查用户是否已存在
        const userExists = await User.findOne({ $or: [{ email }, { username }] });
        if (userExists) {
            return res.status(400).json({
                success: false,
                message: '用户名或邮箱已存在'
            });
        }

        // 创建新用户
        const user = await User.create({
            username,
            email,
            password
        });

        // 返回Token和用户信息
        res.status(201).json({
            success: true,
            token: generateToken(user._id),
            user: {
                id: user._id,
                username: user.username,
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
 * 用户登录
 * @route POST /api/auth/login
 */
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 验证邮箱和密码是否提供
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: '请提供邮箱和密码'
            });
        }

        // 查找用户 (显式选择密码字段，因为模型中默认不返回)
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: '邮箱或密码错误'
            });
        }

        // 验证密码
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: '邮箱或密码错误'
            });
        }

        // 登录成功，返回Token
        res.json({
            success: true,
            token: generateToken(user._id),
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                constitution: user.constitution,
                role: user.role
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
                gender: profile.gender,
                age: profile.age,
                avatar: profile.avatar || '/avatars/default.jpg'
            };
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
