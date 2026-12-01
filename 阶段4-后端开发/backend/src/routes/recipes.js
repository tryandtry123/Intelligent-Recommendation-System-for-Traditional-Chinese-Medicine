/**
 * 药膳食疗路由模块 (Medicated Diet/Recipes Routes)
 *
 * 功能描述：
 * 已从静态 JSON 读取迁移为 MongoDB Recipe 集合持久化检索，
 * 支持分页、关键词搜索、分类统计及体质匹配筛选，并在首次访问时自动幂等初始化数据。
 */
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Recipe = require('../models/Recipe');
const asyncHandler = require('../utils/asyncHandler');
const { ensureRecipesSeeded } = require('../services/recipeSeedService');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @route   GET /api/recipes
 * @desc    多功能检索接口：支持分页、关键词搜索及双维度（分类+体质）混合筛选
 * @access  Public
 */
router.get('/', asyncHandler(async (req, res) => {
    await ensureRecipesSeeded();

    let { page = 1, limit = 50, category, constitution, search } = req.query;
    page = Math.max(1, parseInt(page, 10) || 1);
    limit = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));

    const query = {};
    if (category && category !== '全部') {
        query.category = category;
    }
    if (constitution && constitution !== '全部') {
        query.targetConstitution = constitution;
    }
    if (search && String(search).trim()) {
        const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
        query.$or = [
            { name: regex },
            { pinyin: regex },
            { functions: regex }
        ];
    }

    const total = await Recipe.countDocuments(query);
    const paginatedRecipes = await Recipe.find(query)
        .sort({ createdAt: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();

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
}));

/**
 * @route   GET /api/recipes/categories
 * @desc    获取数据库中所有药膳分类列表
 */
router.get('/categories', asyncHandler(async (req, res) => {
    await ensureRecipesSeeded();
    const categories = await Recipe.distinct('category');
    res.json({
        success: true,
        data: categories
    });
}));

/**
 * @route   GET /api/recipes/constitution/:type
 * @desc    获取适合指定体质的所有药膳
 */
router.get('/constitution/:type', asyncHandler(async (req, res) => {
    await ensureRecipesSeeded();
    const { type } = req.params;
    const filteredRecipes = await Recipe.find({ targetConstitution: type }).lean();

    res.json({
        success: true,
        data: filteredRecipes,
        constitution: type,
        total: filteredRecipes.length
    });
}));

/**
 * @route   GET /api/recipes/category/:category
 * @desc    按烹饪分类获取药膳列表
 */
router.get('/category/:category', asyncHandler(async (req, res) => {
    await ensureRecipesSeeded();
    const { category } = req.params;
    const filteredRecipes = await Recipe.find({ category }).lean();

    res.json({
        success: true,
        data: filteredRecipes,
        category,
        total: filteredRecipes.length
    });
}));

/**
 * @route   GET /api/recipes/:id
 * @desc    根据拼音或 MongoDB ObjectId 获取药膳详情
 */
router.get('/:id', asyncHandler(async (req, res) => {
    await ensureRecipesSeeded();
    const { id } = req.params;
    const query = mongoose.isValidObjectId(id)
        ? { $or: [{ _id: id }, { pinyin: id.toLowerCase() }] }
        : { pinyin: id.toLowerCase() };

    const recipe = await Recipe.findOne(query).lean();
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
}));

module.exports = router;
