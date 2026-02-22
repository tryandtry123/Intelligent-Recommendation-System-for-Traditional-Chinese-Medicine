/**
 * 账户安全路由 (Account Routes)
 */
const express = require('express');
const router = express.Router();
const accountController = require('../controllers/accountController');
const { protect } = require('../middleware/auth');

// 所有路由均需要登录
router.use(protect);

/**
 * @route   PUT /api/account/change-password
 * @desc    修改密码
 * @access  Private
 */
router.put('/change-password', accountController.changePassword);

/**
 * @route   GET /api/account/login-history
 * @desc    获取登录历史记录
 * @access  Private
 */
router.get('/login-history', accountController.getLoginHistory);

module.exports = router;
