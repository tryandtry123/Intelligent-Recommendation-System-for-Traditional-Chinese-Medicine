/**
 * 药膳食疗路由模块 (Medicated Diet/Recipes Routes)
 * 
 * 功能描述：
 * 该模块将中医“药食同源”理论转化为具体的食谱推荐。
 * 支持根据用户的健康状态（体质）匹配最适合的药膳方案，包含汤、粥、茶等分类。
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

// --- 静态初始化：从本地 JSON 加载药膳知识库 ---
const recipesPath = path.join(__dirname, '../data/recipes.json');
let recipes = [];

try {
    // 同步读取药膳数据，确保服务启动时数据可用
    recipes = JSON.parse(fs.readFileSync(recipesPath, 'utf8'));
} catch (error) {
    console.error('加载药膳数据失败:', error.message);
}

/**
 * @route   GET /api/recipes
 * @desc    多功能检索接口：支持分页、关键词搜索及双维度（分类+体质）混合筛选
 * @access  Public
 * @query   {number} page - 当前页码
 * @query   {string} category - 药膳分类（汤品/粥品等）
 * @query   {string} constitution - 目标改善体质
 * @query   {string} search - 全文搜索关键词
 */
router.get('/', (req, res) => {
    try {
        let { page = 1, limit = 50, category, constitution, search } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);

        let filteredRecipes = [...recipes];

        // 逻辑1：执行分类过滤
        if (category && category !== '全部') {
            filteredRecipes = filteredRecipes.filter(r => r.category === category);
        }

        // 逻辑2：执行体质匹配过滤
        if (constitution && constitution !== '全部') {
            filteredRecipes = filteredRecipes.filter(r =>
                r.targetConstitution && r.targetConstitution.includes(constitution)
            );
        }

        // 逻辑3：执行全文搜索（包含名称、拼音及主治功效）
        if (search) {
            const searchLower = search.toLowerCase();
            filteredRecipes = filteredRecipes.filter(r =>
                r.name.includes(search) ||
                r.pinyin.toLowerCase().includes(searchLower) ||
                r.functions.includes(search)
            );
        }

        // 逻辑4：基于分页参数切片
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
 * @desc    提取并获取数据库中存在的所有药膳分类列表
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
 * @desc    特定体质专项推荐：快速获取适合某一体质的所有药膳
 * @param   {string} type - 体质名称（如：平和质、阴虚质）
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
 * @desc    按烹饪分类获取药膳列表
 * @param   {string} category - 如：汤品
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
 * @desc    根据拼音 ID 获取药膳的详细做法、核心配方及注意事项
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
