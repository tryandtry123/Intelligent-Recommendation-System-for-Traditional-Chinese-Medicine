/**
 * 药膳食疗模型 (Recipe Model)
 *
 * 将原本仅存于 recipes.json 的药膳数据规范化入库，
 * 支持分页检索、体质筛选、分类统计及后续商品化/收藏扩展。
 */
const mongoose = require('mongoose');
const { ALL_CONSTITUTIONS } = require('../constants/tcm');

const ingredientSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    amount: { type: String, default: '' },
    type: {
        type: String,
        enum: ['herb', 'food', 'seasoning'],
        default: 'food'
    }
}, { _id: false });

const recipeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, '药膳名称是必填项'],
        unique: true,
        trim: true
    },
    pinyin: {
        type: String,
        required: [true, '拼音是必填项'],
        unique: true,
        trim: true,
        lowercase: true
    },
    category: {
        type: String,
        required: [true, '分类是必填项'],
        trim: true
    },
    targetConstitution: [{
        type: String,
        enum: ALL_CONSTITUTIONS
    }],
    ingredients: [ingredientSchema],
    steps: [{
        type: String
    }],
    functions: {
        type: String,
        default: ''
    },
    tips: {
        type: String,
        default: ''
    },
    cookingTime: {
        type: String,
        default: ''
    },
    difficulty: {
        type: String,
        default: '简单'
    },
    imageUrl: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

recipeSchema.index({ category: 1 });
recipeSchema.index({ targetConstitution: 1 });

module.exports = mongoose.model('Recipe', recipeSchema);
