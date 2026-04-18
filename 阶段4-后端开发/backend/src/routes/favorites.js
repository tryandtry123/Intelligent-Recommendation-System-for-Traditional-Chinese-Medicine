/**
 * 收藏管理路由模块 (Favorites Management Routes)
 * 
 * 功能描述：
 * 允许用户对自己感兴趣的方剂进行收藏管理，以便快速索引和查看。
 * 为增强个性化体验，该模块所有接口均要求 Token 认证。
 */
const express = require('express');
const router = express.Router();
const favoriteController = require('../controllers/favoriteController');
const { protect } = require('../middleware/auth');

// 全局中间件：强制登录保护
router.use(protect);

/**
 * @route   GET /api/favorites
 * @desc    获取当前用户的个人收藏列表（包含方剂的精简详情）
 * @access  Private
 */
router.get('/', favoriteController.getFavorites);

/**
 * @route   PUT /api/favorites/:id
 * @desc    对指定方剂进行“点亮/取消收藏”操作（开关逻辑）
 * @access  Private
 */
router.put('/:id', favoriteController.toggleFavorite);

module.exports = router;
