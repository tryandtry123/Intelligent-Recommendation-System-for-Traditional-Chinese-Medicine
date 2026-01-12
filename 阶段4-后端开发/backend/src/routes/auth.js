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
 * @route   PUT /api/auth/favorites/:id
 * @desc    切换收藏状态
 * @access  Private
 */
router.put('/favorites/:id', protect, authController.toggleFavorite);

module.exports = router;
