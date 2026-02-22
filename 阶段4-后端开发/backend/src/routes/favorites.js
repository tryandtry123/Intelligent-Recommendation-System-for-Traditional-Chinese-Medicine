/**
 * 收藏管理路由 (Favorites Routes)
 */
const express = require('express');
const router = express.Router();
const favoriteController = require('../controllers/favoriteController');
const { protect } = require('../middleware/auth');

// 所有路由均需要登录
router.use(protect);

/**
 * @route   GET /api/favorites
 * @desc    获取收藏列表（含方剂详情）
 * @access  Private
 */
router.get('/', favoriteController.getFavorites);

/**
 * @route   PUT /api/favorites/:id
 * @desc    切换收藏状态（添加/取消收藏）
 * @access  Private
 */
router.put('/:id', favoriteController.toggleFavorite);

module.exports = router;
