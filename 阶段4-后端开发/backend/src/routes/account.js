/**
 * 账户安全路由模块 (Account Security Routes)
 * 
 * 功能描述：
 * 该模块负责处理与用户账户安全相关的操作，如密码修改和登录审计。
 * 为了保护用户隐私，该模块下的所有接口都强制要求 Token 认证。
 */
const express = require('express');
const router = express.Router();
const accountController = require('../controllers/accountController');
const { protect } = require('../middleware/auth');

// 全局中间件：确保以下所有操作均需用户登录
router.use(protect);

/**
 * @route   PUT /api/account/change-password
 * @desc    修改当前登录用户的密码
 * @access  Private (需要登录)
 * @param   {string} oldPassword - 旧密码
 * @param   {string} newPassword - 新密码
 */
router.put('/change-password', accountController.changePassword);

/**
 * @route   GET /api/account/login-history
 * @desc    获取当前用户的登录历史记录（包含 IP、设备及登录时间）
 * @access  Private (需要登录)
 */
router.get('/login-history', accountController.getLoginHistory);

module.exports = router;
