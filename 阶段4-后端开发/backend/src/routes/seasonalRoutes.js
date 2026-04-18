/**
 * 四季养生与节气路由模块 (Seasonal & Solar Terms Routes)
 * 
 * 功能描述：
 * 该模块将中医“天人相应”的思想落实到代码中，根据当前公历日期自动推算节气，
 * 并提供针对性的养生、饮食及生活起居建议。
 */
const express = require('express');
const router = express.Router();
const seasonalController = require('../controllers/seasonalController');

/**
 * @route   GET /api/seasonal/current
 * @desc    获取当前日期所在的节气及其详细养生攻略
 * @access  Public
 */
router.get('/current', seasonalController.getCurrentSeasonalAdvice);

/**
 * @route   GET /api/seasonal/all
 * @desc    获取全年度二十四节气的百科式列表（用于节气日历展示）
 * @access  Public
 */
router.get('/all', seasonalController.getAllSolarTerms);

module.exports = router;
