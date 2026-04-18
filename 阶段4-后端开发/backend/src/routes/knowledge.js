/**
 * 中医科普知识路由模块 (TCM Knowledge/Article Routes)
 * 
 * 功能描述：
 * 该模块负责向用户提供中医药科普文章、养生知识及常见问题的解答。
 * 支持按分类导航和热门度排序，是系统“导诊”和“科普”功能的核心。
 */
const express = require('express');
const router = express.Router();
const {
    getArticles,
    getArticleById,
    getCategories,
    getPopularArticles
} = require('../controllers/knowledgeController');

/**
 * @route   GET /api/knowledge/categories
 * @desc    获取文章分类列表（如：经络穴位、食疗养生、针灸按摩等）
 */
router.get('/categories', getCategories);

/**
 * @route   GET /api/knowledge/popular
 * @desc    获取高点击量的热门推荐文章
 */
router.get('/popular', getPopularArticles);

/**
 * @route   GET /api/knowledge
 * @desc    分页获取科普文章列表（支持按分类筛选）
 */
router.get('/', getArticles);

/**
 * @route   GET /api/knowledge/:id
 * @desc    获取特定科普文章的正文详情及阅读统计
 */
router.get('/:id', getArticleById);

module.exports = router;
