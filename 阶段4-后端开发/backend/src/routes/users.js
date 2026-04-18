/**
 * 用户档案路由模块 (User Profile Routes)
 * 
 * 功能描述：
 * 该模块负责维护用户的个人基础资料。
 * 包含对“我”的信息查询、资料更新（姓名、性别、出生日期）以及用户行为统计。
 */
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');

// 全局中间件：确保以下所有请求均已通过身份验证
router.use(protect);

/**
 * @route   GET /api/users/me
 * @desc    获取当前登录用户的完整档案（含角色、头像、注册时间）
 * @access  Private
 */
router.get('/me', userController.getMe);

/**
 * @route   PUT /api/users/profile
 * @desc    更新用户的基本信息（姓名、联系方式、头像 URL 等）
 * @access  Private
 */
router.put('/profile', userController.updateProfile);

/**
 * @route   GET /api/users/stats
 * @desc    获取用户的平台活跃数据（如：收藏数、问诊数、发帖数等）
 * @access  Private
 */
router.get('/stats', userController.getStats);

module.exports = router;
