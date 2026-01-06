/**
 * 药膳食疗路由
 * 提供药膳食谱的查询接口
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

// 加载药膳数据
const recipesPath = path.join(__dirname, '../data/recipes.json');
let recipes = [];

try {
    recipes = JSON.parse(fs.readFileSync(recipesPath, 'utf8'));
} catch (error) {
    console.error('加载药膳数据失败:', error.message);
}

/**
 * @route   GET /api/recipes
 * @desc    获取所有药膳（支持分页和筛选）
 * @query   page - 页码（默认1）
 * @query   limit - 每页数量（默认20）
 * @query   category - 分类筛选（汤品/粥品/菜肴/茶饮/甜品）
 * @query   constitution - 体质筛选
 * @query   search - 搜索关键词
 */
router.get('/', (req, res) => {
    try {
        let { page = 1, limit = 50, category, constitution, search } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);

        let filteredRecipes = [...recipes];

        // 按分类筛选
        if (category && category !== '全部') {
            filteredRecipes = filteredRecipes.filter(r => r.category === category);
        }

        // 按体质筛选
        if (constitution && constitution !== '全部') {
            filteredRecipes = filteredRecipes.filter(r =>
                r.targetConstitution && r.targetConstitution.includes(constitution)
            );
        }

        // 搜索
        if (search) {
            const searchLower = search.toLowerCase();
            filteredRecipes = filteredRecipes.filter(r =>
                r.name.includes(search) ||
                r.pinyin.toLowerCase().includes(searchLower) ||
                r.functions.includes(search)
            );
        }

        // 分页
        const total = filteredRecipes.length;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedRecipes = filteredRecipes.slice(startIndex, endIndex);

        res.json({
            success: true,
            data: paginatedRecipes,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '获取药膳列表失败',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/recipes/categories
 * @desc    获取所有药膳分类
 */
router.get('/categories', (req, res) => {
    try {
        const categories = [...new Set(recipes.map(r => r.category))];
        res.json({
            success: true,
            data: categories
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '获取分类失败',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/recipes/constitution/:type
 * @desc    按体质获取推荐药膳
 * @param   type - 体质类型（如：气虚质、阳虚质等）
 */
router.get('/constitution/:type', (req, res) => {
    try {
        const { type } = req.params;
        const filteredRecipes = recipes.filter(r =>
            r.targetConstitution && r.targetConstitution.includes(type)
        );

        res.json({
            success: true,
            data: filteredRecipes,
            constitution: type,
            total: filteredRecipes.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '获取体质推荐药膳失败',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/recipes/category/:category
 * @desc    按分类获取药膳
 * @param   category - 分类名称（汤品/粥品/菜肴/茶饮/甜品）
 */
router.get('/category/:category', (req, res) => {
    try {
        const { category } = req.params;
        const filteredRecipes = recipes.filter(r => r.category === category);

        res.json({
            success: true,
            data: filteredRecipes,
            category,
            total: filteredRecipes.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '获取分类药膳失败',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/recipes/:id
 * @desc    获取单个药膳详情（通过拼音）
 * @param   id - 药膳拼音
 */
router.get('/:id', (req, res) => {
    try {
        const { id } = req.params;
        const recipe = recipes.find(r => r.pinyin === id);

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: '未找到该药膳'
            });
        }

        res.json({
            success: true,
            data: recipe
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '获取药膳详情失败',
            error: error.message
        });
    }
});

module.exports = router;
