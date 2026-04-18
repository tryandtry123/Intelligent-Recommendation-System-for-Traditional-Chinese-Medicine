/**
 * 社区帖子模型 (Post Model)
 * 
 * 职责描述：
 * 该模型是系统的“医患互动社区”数据基座。
 * 采取了“发帖-回帖”架构，支持类似知乎/百度贴吧的问答互动及优质内容沉淀。
 * 
 * 设计亮点：
 * 1. 【嵌套回复】：采用 sub-document 模式存储回复 (replies)，保证帖子与评论的读取原子性。
 * 2. 【智能互动】：支持点赞 (likes) 统计，通过存储用户 ID 数组实现点赞去重。
 * 3. 【知识闭环】：作者可标记某个回复为“最佳答案” (acceptedReply)，将普通帖子转化为高质量问答。
 */
const mongoose = require('mongoose');

/**
 * 回复/评论 Schema (子文档)
 */
const replySchema = new mongoose.Schema({
    // 回复纯文本内容
    content: {
        type: String,
        required: true
    },
    // 回复人关联
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // 针对该回复的点赞用户名单
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    // 标记是否被帖子主采纳为最佳答案
    isAccepted: {
        type: Boolean,
        default: false
    }
}, {
    // 记录回复的具体发表时间
    timestamps: true
});

const postSchema = new mongoose.Schema({
    // 帖子主标题：核心索引字段
    title: {
        type: String,
        required: true,
        trim: true
    },
    // 帖子详细内容 (支持 HTML)
    content: {
        type: String,
        required: true
    },
    // 发帖人关联
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // 自定义标签类别 (如：养生、体质、食疗)
    tags: [{
        type: String,
        trim: true
    }],
    // 浏览量统计 (PV)
    views: {
        type: Number,
        default: 0
    },
    // 主帖点赞用户名单
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    // 回复内容数组：子文档集合
    replies: [replySchema],
    // 最佳答案引用：指向某条特定回复的 _id
    acceptedReply: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    }
}, {
    // 记录主帖的发布及最后修补时间
    timestamps: true
});

/**
 * 搜索引擎索引：
 * 创建基于标题和正文的全文索引 (Text Index)，支持社区内的全局关键词检索。
 */
postSchema.index({ title: 'text', content: 'text' });

module.exports = mongoose.model('Post', postSchema);
