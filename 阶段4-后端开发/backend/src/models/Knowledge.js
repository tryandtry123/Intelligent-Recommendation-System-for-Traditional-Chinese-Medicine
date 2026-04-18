/**
 * 中医科普知识模型 (Knowledge Model)
 * 
 * 职责描述：
 * 该模型是系统的“内容运营中心”。
 * 负责存储中医基础理论、诊断方法、养生健康等科普文章，旨在通过优质内容增强用户粘性。
 * 
 * 核心功能字段：
 * 1. 【分类映射】：严格的 category 枚举，适配前端不同的导航模块。
 * 2. 【时令关联】：seasonalTerm 字段实现文章与“二十四节气”的动态联动（如冬至推药膳）。
 * 3. 【分级管理】：难度等级 (difficulty) 与阅读时间预估 (readTime)，提升阅读体验。
 * 4. 【排序优化】：通过 sortOrder 实现后台人工置顶。
 */
const mongoose = require('mongoose');

const knowledgeSchema = new mongoose.Schema({
    // 文章标题：具备系统唯一性，防止重复录入
    title: {
        type: String,
        required: [true, '文章标题是必填项'],
        unique: true,
        trim: true
    },
    // 搜索引擎助记符：辅助拼音模糊搜索
    pinyin: {
        type: String,
        trim: true,
        lowercase: true
    },
    // 专业分类
    category: {
        type: String,
        required: [true, '分类是必填项'],
        enum: ['基础理论', '诊断方法', '体质养生', '经络穴位', '养生保健', '时令药膳', '其他']
    },
    // 【节气标签】：用于季节性养生内容的自动精准推送
    seasonalTerm: {
        type: String,
        trim: true
    },
    // 引言/摘要：展示在列表页的简短描述
    summary: {
        type: String,
        required: [true, '摘要是必填项'],
        maxlength: 500
    },
    // 文章主体：通常存储富文本或 Markdown 渲染后的 HTML 代码
    content: {
        type: String,
        required: [true, '文章内容是必填项']
    },
    // 封面图 URL
    imageUrl: {
        type: String,
        default: ''
    },
    // 关键词标签：用于聚合推荐及 SEO 优化
    tags: [{
        type: String,
        trim: true
    }],
    // 流量热度统计：阅读计数器
    viewCount: {
        type: Number,
        default: 0
    },
    // 面向人群标识
    difficulty: {
        type: String,
        enum: ['入门', '进阶', '专业'],
        default: '入门'
    },
    // 【UX优化】：预估阅读耗时长短
    readTime: {
        type: Number,
        default: 5
    },
    // 逻辑开关：内容发布状态控制
    isPublished: {
        type: Boolean,
        default: true
    },
    // 人为干预权重：数字越大，在列表中的位置越靠前
    sortOrder: {
        type: Number,
        default: 0
    }
}, {
    // 记录文章的撰写及修补时间线
    timestamps: true
});

/**
 * 数据库索引策略：
 * 1. 复合索引：加速按分类进行权重排序后的列表渲染。
 * 2. 全文索引：支持标题、摘要及标签的全局关键词模糊搜索。
 */
knowledgeSchema.index({ category: 1, sortOrder: -1 });
knowledgeSchema.index({ title: 'text', summary: 'text', tags: 'text' });

module.exports = mongoose.model('Knowledge', knowledgeSchema);
