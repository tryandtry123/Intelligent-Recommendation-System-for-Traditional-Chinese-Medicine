/**
 * 账户安全控制器 (Account Controller)
 * 
 * 职责描述：
 * 该控制器专门负责处理与用户账号安全性相关的业务逻辑。
 * 主要包含敏感操作的校验（如旧密码验证）以及用户登录审计数据的检索。
 */
const User = require('../models/User');

/**
 * 修改密码
 * 流程：通过旧密码验证身份 -> 检查新密码强度 -> 更新加密后的密码
 * @route PUT /api/account/change-password
 */
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.id;

        // 1. 基础校验：确保请求体完整
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: '请提供当前密码和新密码'
            });
        }

        // 2. 强度校验：满足最小长度要求
        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: '新密码至少需要6个字符'
            });
        }

        // 3. 权限校验：获取包含密码哈希的用户对象
        const user = await User.findById(userId).select('+password');

        // 社交账号保护：微信直接登录的账户没有初始密码，不可直接修改
        if (!user || !user.password) {
            return res.status(400).json({
                success: false,
                message: '该账户无法修改密码（可能是微信登录账户）'
            });
        }

        // 4. 身份再验证：对比哈希值确认当前操作者拥有该账户
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: '当前密码错误'
            });
        }

        // 5. 业务逻辑校验：新旧密码不能相同
        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: '新密码不能与当前密码相同'
            });
        }

        // 6. 持久化存储：User 模型中的 pre-save 钩子会自动处理新密码的哈希化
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
 * 功能：检索用户最近的登录活动（IP、时间、浏览器等），用于安全审计。
 * @route GET /api/account/login-history
 */
exports.getLoginHistory = async (req, res) => {
    try {
        // 只查询登录历史子文档，优化查询性能
        const user = await User.findById(req.user.id).select('loginHistory');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        res.json({
            success: true,
            // 业务处理：反转数组，让用户优先看到最新一条登录记录
            data: user.loginHistory.reverse()
        });
    } catch (error) {
        console.error('获取登录历史失败:', error);
        res.status(500).json({
            success: false,
            message: '获取登录历史失败'
        });
    }
};
