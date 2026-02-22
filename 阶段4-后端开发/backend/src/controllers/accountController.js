/**
 * 账户安全控制器 (Account Controller)
 * 负责密码修改和登录历史等安全相关功能
 */
const User = require('../models/User');

/**
 * 修改密码
 * @route PUT /api/account/change-password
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
            ...(process.env.NODE_ENV !== 'production' && { error: error.message })
        });
    }
};

/**
 * 获取登录历史记录
 * @route GET /api/account/login-history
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
