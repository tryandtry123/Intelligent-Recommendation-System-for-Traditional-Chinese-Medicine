/**
 * 中医科普知识模型 (Knowledge Model)
 * 存储中医科普文章，包括基础理论、诊断方法、体质养生、经络穴位等内容
 */
const mongoose = require('mongoose');

const knowledgeSchema = new mongoose.Schema({
    // 文章标题
    title: {
        type: String,
        required: [true, '文章标题是必填项'],
        unique: true,
        trim: true
    },
    // 拼音：用于搜索和排序
    pinyin: {
        type: String,
        trim: true,
        lowercase: true
    },
    // 分类
    category: {
        type: String,
        required: [true, '分类是必填项'],
        enum: ['基础理论', '诊断方法', '体质养生', '经络穴位', '养生保健', '时令药膳', '其他']
    },
    // 关联的节气（用于时令药膳类文章）
    seasonalTerm: {
        type: String,
        trim: true
    },
    // 摘要
    summary: {
        type: String,
        required: [true, '摘要是必填项'],
        maxlength: 500
    },
    // 文章内容 (支持HTML富文本)
    content: {
        type: String,
        required: [true, '文章内容是必填项']
    },
    // 封面图片
    imageUrl: {
        type: String,
        default: ''
    },
    // 标签
    tags: [{
        type: String,
        trim: true
    }],
    // 阅读次数
    viewCount: {
        type: Number,
        default: 0
    },
    // 难度级别
    difficulty: {
        type: String,
        enum: ['入门', '进阶', '专业'],
        default: '入门'
    },
    // 预计阅读时间(分钟)
    readTime: {
        type: Number,
        default: 5
    },
    // 是否发布
    isPublished: {
        type: Boolean,
        default: true
    },
    // 排序权重
    sortOrder: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// 索引优化
knowledgeSchema.index({ category: 1, sortOrder: -1 });
knowledgeSchema.index({ title: 'text', summary: 'text', tags: 'text' });

module.exports = mongoose.model('Knowledge', knowledgeSchema);
