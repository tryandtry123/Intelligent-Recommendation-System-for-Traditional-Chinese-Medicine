/**
 * 方剂模型 (Prescription Model)
 * 存储中医方剂的组成、功效、主治及适用体质等信息
 */
const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
    // 方剂名称：唯一
    name: {
        type: String,
        required: [true, '方剂名称是必填项'],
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
    // 分类：如解表剂、清热剂等
    category: {
        type: String,
        required: [true, '分类是必填项']
    },
    // 组成：包含药材引用、名称、剂量及角色
    composition: [{
        // 关联药材模型
        herb: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Herb'
        },
        // 药材名称（冗余存储，方便查询）
        herbName: {
            type: String,
            required: true
        },
        // 剂量（如：10g）
        dosage: {
            type: String,
            required: true
        },
        // 在方剂中的角色（君臣佐使）
        role: {
            type: String,
            enum: ['君药', '臣药', '佐药', '使药', '']
        }
    }],
    // 功效：方剂的主要作用
    functions: {
        type: String,
        required: [true, '功效是必填项']
    },
    // 主治：针对的症状列表
    indications: [{
        type: String,
        required: true
    }],
    // 出处：如《伤寒论》
    source: {
        type: String,
        default: ''
    },
    // 适用体质：枚举数组
    targetConstitution: [{
        type: String,
        enum: ['平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质', '湿热质', '血瘀质', '血虚质', '气郁质', '特禀质']
    }],
    // 用法：如水煎服
    usage: {
        type: String,
        default: ''
    },
    // 注意事项
    cautions: {
        type: String,
        default: ''
    },
    // 加减变化
    modifications: [{
        condition: String, // 症状变化
        herbs: String      // 药材调整
    }],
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

module.exports = mongoose.model('Prescription', prescriptionSchema);
