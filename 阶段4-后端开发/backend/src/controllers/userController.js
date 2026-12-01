/**
 * 用户信息控制器 (User Controller)
 * 
 * 职责描述：
 * 负责维护平台用户的“数字画像”。
 * 处理基础资料的 CRUD，并聚合用户的行为统计数据（如收藏总数、诊断频次）。
 */
const User = require('../models/User');
const Recommendation = require('../models/Recommendation');

/**
 * 获取我的完整档案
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
 * 更新个人资料 (档案维护)
 * 流程：冲突检测 -> 数据清洗 -> 安全提交
 * @route PUT /api/users/profile
 */
exports.updateProfile = async (req, res) => {
    try {
        const { username, profile, healthProfile } = req.body;
        const userId = req.user.id;

        // 1. 唯一性审计：如果用户尝试修改用户名，需确保新名称未被他人占用
        if (username) {
            const existingUser = await User.findOne({ username, _id: { $ne: userId } });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: '用户名已被占用'
                });
            }
        }

        // 2. 脏数据清洗与字段保护
        const updateData = {};
        if (username) updateData.username = username;

        // 允许手动覆盖体质类型（例如用户重新进行了线下诊断）
        if (req.body.constitution !== undefined) {
            updateData.constitution = req.body.constitution;
        }

        if (profile) {
            updateData.profile = {
                avatar: profile.avatar || '/avatars/default.jpg'
            };

            if (profile.gender) {
                updateData.profile.gender = profile.gender;
            }

            if (profile.age) {
                updateData.profile.age = profile.age;
            }
        }

        if (healthProfile && typeof healthProfile === 'object') {
            const toCleanArray = (val) => {
                if (Array.isArray(val)) return [...new Set(val.map((v) => String(v).trim()).filter(Boolean))];
                if (typeof val === 'string') return [...new Set(val.split(/[,，、\s]+/).map((v) => v.trim()).filter(Boolean))];
                return [];
            };

            updateData.healthProfile = {
                isPregnant: Boolean(healthProfile.isPregnant),
                isLactating: Boolean(healthProfile.isLactating),
                allergies: toCleanArray(healthProfile.allergies),
                chronicConditions: toCleanArray(healthProfile.chronicConditions)
            };
        }

        // 3. 原子级更新，并重新运行 Schema 验证器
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
                profile: user.profile,
                healthProfile: user.healthProfile || {}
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
 * 聚合统计用户活跃度
 * 功能：汇总用户在平台产生的价值数据。
 * @route GET /api/users/stats
 */
exports.getStats = async (req, res) => {
    try {
        const userId = req.user.id;

        // 并发统计 (后续可优化为 Promise.all)
        // 1. 累计诊断次数
        const diagnosisCount = await Recommendation.countDocuments({ userId });

        // 2. 累计收藏方剂数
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
