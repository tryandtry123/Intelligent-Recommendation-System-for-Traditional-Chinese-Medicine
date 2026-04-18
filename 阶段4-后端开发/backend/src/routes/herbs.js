/**
 * 中药材数据路由模块 (Herbs Data Routes)
 * 
 * 功能描述：
 * 该模块作为系统的“电子药典”，提供对中药材库的全面检索引录。
 * 包含基础信息、药性、归经及功效等详尽数据，为推荐系统提供底层支撑。
 */
const express = require('express');
const router = express.Router();
const herbController = require('../controllers/herbController');

/**
 * @route   GET /api/herbs
 * @desc    获取所有中草药简要列表（支持分页）
 */
router.get('/', herbController.getAllHerbs);

/**
 * @route   GET /api/herbs/search/:name
 * @desc    按草药名称（或模糊关键词）进行快速搜索
 */
router.get('/search/:name', herbController.searchHerbByName);

/**
 * @route   GET /api/herbs/:id
 * @desc    获取特定中药材的完整详情（性味、主治、禁忌等）
 */
router.get('/:id', herbController.getHerbById);

module.exports = router;
