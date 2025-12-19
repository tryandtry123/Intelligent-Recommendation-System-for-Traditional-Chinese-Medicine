const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendationController');

const { protect, optionalProtect } = require('../middleware/auth');

/**
 * @route   POST /api/recommend
 * @desc    根据体质和症状生成方剂推荐（支持知识图谱嵌入算法）
 * @access  Public (原型阶段)
 */
router.post('/', optionalProtect, recommendationController.generateRecommendation);

/**
 * @route   GET /api/recommend/history
 * @desc    获取当前用户的推荐历史记录
 * @access  Private
 */
router.get('/history', protect, recommendationController.getHistory);

/**
 * @route   GET /api/recommend/symptoms
 * @desc    获取标准症状列表（供前端选择使用）
 * @access  Public
 */
router.get('/symptoms', recommendationController.getSymptomsList);

module.exports = router;
