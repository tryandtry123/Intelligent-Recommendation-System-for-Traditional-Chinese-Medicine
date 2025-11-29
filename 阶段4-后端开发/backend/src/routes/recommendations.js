const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendationController');

/**
 * @route   POST /api/recommend
 * @desc    根据体质和症状生成方剂推荐
 * @access  Public (原型阶段)
 */
router.post('/', recommendationController.generateRecommendation);

module.exports = router;
