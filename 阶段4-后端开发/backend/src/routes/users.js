/**
 * 用户信息路由 (Users Routes)
 */
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');

// 所有路由均需要登录
router.use(protect);

/**
 * @route   GET /api/users/me
 * @desc    获取当前用户信息
 * @access  Private
 */
router.get('/me', userController.getMe);

/**
 * @route   PUT /api/users/profile
 * @desc    更新用户个人资料
 * @access  Private
 */
router.put('/profile', userController.updateProfile);

/**
 * @route   GET /api/users/stats
 * @desc    获取用户统计数据
 * @access  Private
 */
router.get('/stats', userController.getStats);

module.exports = router;
