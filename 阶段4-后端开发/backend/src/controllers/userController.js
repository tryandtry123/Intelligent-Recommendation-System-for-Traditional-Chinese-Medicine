/**
 * 用户信息控制器 (User Controller)
 * 负责用户个人信息的查询、更新和统计
 */
const User = require('../models/User');
const Recommendation = require('../models/Recommendation');

/**
 * 获取当前用户信息
 * @route GET /api/users/me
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
 * @route PUT /api/users/profile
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
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 获取用户统计数据
 * @route GET /api/users/stats
 */
exports.getStats = async (req, res) => {
    try {
        const userId = req.user.id;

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
