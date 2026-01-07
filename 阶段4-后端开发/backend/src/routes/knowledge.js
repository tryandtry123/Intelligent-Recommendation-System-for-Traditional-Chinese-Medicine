/**
 * 中医科普知识路由 (Knowledge Routes)
 */
const express = require('express');
const router = express.Router();
const {
    getArticles,
    getArticleById,
    getCategories,
    getPopularArticles
} = require('../controllers/knowledgeController');

// 获取所有分类
router.get('/categories', getCategories);

// 获取热门文章
router.get('/popular', getPopularArticles);

// 获取文章列表
router.get('/', getArticles);

// 获取单篇文章
router.get('/:id', getArticleById);

module.exports = router;
