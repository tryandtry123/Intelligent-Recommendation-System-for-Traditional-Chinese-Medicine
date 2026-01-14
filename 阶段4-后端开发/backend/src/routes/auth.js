const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');

/**
 * @route   POST /api/auth/register
 * @desc    注册新用户
 * @access  Public
 */
router.post('/register', authController.register);

/**
 * @route   POST /api/auth/login
 * @desc    用户登录
 * @access  Public
 */
router.post('/login', authController.login);

/**
 * @route   POST /api/auth/wechat
 * @desc    微信公众号网页授权登录
 * @access  Public
 */
router.post('/wechat', authController.wechatLogin);

/**
 * @route   GET /api/auth/me
 * @desc    获取当前用户信息
 * @access  Private
 */
router.get('/me', protect, authController.getMe);

/**
 * @route   PUT /api/auth/profile
 * @desc    更新用户个人资料
 * @access  Private
 */
router.put('/profile', protect, authController.updateProfile);

/**
 * @route   GET /api/auth/stats
 * @desc    获取用户统计数据
 * @access  Private
 */
router.get('/stats', protect, authController.getStats);

/**
 * @route   PUT /api/auth/change-password
 * @desc    修改密码
 * @access  Private
 */
router.put('/change-password', protect, authController.changePassword);

/**
 * @route   PUT /api/auth/favorites/:id
 * @desc    切换收藏状态
 * @access  Private
 */
router.put('/favorites/:id', protect, authController.toggleFavorite);

/**
 * @route   GET /api/auth/login-history
 * @desc    获取登录历史记录
 * @access  Private
 */
router.get('/login-history', protect, authController.getLoginHistory);

module.exports = router;
