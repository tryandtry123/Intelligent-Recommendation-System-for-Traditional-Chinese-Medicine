/**
 * 中药材模型 (Herb Model)
 * 存储中药材的基本属性、药性、功效等信息
 */
const mongoose = require('mongoose');

const herbSchema = new mongoose.Schema({
    // 药材名称：唯一
    name: {
        type: String,
        required: [true, '药材名称是必填项'],
        unique: true,
        trim: true
    },
    // 拼音：用于搜索和排序
    pinyin: {
        type: String,
        required: [true, '拼音是必填项'],
        trim: true,
        lowercase: true
    },
    // 别名：数组存储
    alias: [{
        type: String,
        trim: true
    }],
    // 药性：四气五味中的“气”
    properties: {
        type: String,
        required: [true, '药性是必填项'],
        enum: ['温', '寒', '热', '凉', '平', '微温', '微寒', '微凉', '大热', '大寒']
    },
    // 药味：酸、苦、甘、辛、咸等
    taste: {
        type: String,
        required: [true, '药味是必填项']
    },
    // 归经：所属经络
    meridians: [{
        type: String,
        required: true
    }],
    // 功效：主要作用
    functions: {
        type: String,
        required: [true, '功效是必填项']
    },
    // 主治：针对的病症
    indications: {
        type: String,
        required: [true, '主治是必填项']
    },
    // 用法用量
    dosage: {
        type: String,
        required: [true, '用法用量是必填项']
    },
    // 使用禁忌
    contraindications: {
        type: String,
        default: ''
    },
    // 图片URL
    imageUrl: {
        type: String,
        default: ''
    },
    // 详细描述
    description: {
        type: String,
        default: ''
    },
    // 创建时间
    createdAt: {
        type: Date,
        default: Date.now
    },
    // 更新时间
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    // 自动管理 createdAt 和 updatedAt
    timestamps: true
});

module.exports = mongoose.model('Herb', herbSchema);
