/**
 * 方剂模型 (Prescription Model)
 * 
 * 职责描述：
 * 该模型是中医药知识图谱的核心节点，承载“方-药”对应关系。
 * 它不仅存储了经典名方的原始组成（药材、剂量、炮制要求），还定义了临床应用的边界（主治、禁忌、体质匹配）。
 * 
 * 数据结构特点：
 * 1. 【组成与角色】：深度映射“君、臣、佐、使”中医组方原则。
 * 2. 【症状映射】：通过 indications 数组实现与推荐系统的精准对接。
 * 3. 【加减化裁】：支持临床常见症状变动时的动态加减建议。
 */
const mongoose = require('mongoose');
const { ALL_CONSTITUTIONS } = require('../constants/tcm');

const prescriptionSchema = new mongoose.Schema({
    // 方剂唯一识别名 (如：六味地黄丸)
    name: {
        type: String,
        required: [true, '方剂名称是必填项'],
        unique: true,
        trim: true
    },
    // 方剂索引名：用于后端高效筛选及前端快速搜索
    pinyin: {
        type: String,
        required: [true, '拼音是必填项'],
        trim: true,
        lowercase: true
    },
    // 主要功能分类 (如：补益剂、解表剂、清热剂)
    category: {
        type: String,
        required: [true, '分类是必填项']
    },
    // 【核心组成】：方剂的药味配比
    composition: [{
        // 外部关联：引向 Herb (中药材) 模型的详细性味归经资料
        herb: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Herb'
        },
        // 字段冗余：记录药材名称，减少关联查询的数据库开销
        herbName: {
            type: String,
            required: true
        },
        // 剂量规格 (如：15g, 3枚)
        dosage: {
            type: String,
            required: true
        },
        // 【组方地位】：遵循中医“君臣佐使”原则，体现药力主从
        role: {
            type: String,
            enum: ['君药', '臣药', '佐药', '使药', '']
        }
    }],
    // 临床总结：方剂的核心作用 (如：滋阴补肾)
    functions: {
        type: String,
        required: [true, '功效是必填项']
    },
    // 【主治证候】：与推荐系统症状库打通的关键字段
    indications: [{
        type: String,
        required: true
    }],
    // 方剂来源：溯源典籍 (如：《小儿药证直诀》)
    source: {
        type: String,
        default: ''
    },
    // 【智能筛选因子】：该方剂适配的体质倾向
    targetConstitution: [{
        type: String,
        enum: ALL_CONSTITUTIONS
    }],
    // 煎服法说明 (如：水煎，空腹服)
    usage: {
        type: String,
        default: ''
    },
    // 临床使用禁忌与安全提示
    cautions: {
        type: String,
        default: ''
    },
    // 【加减化裁】：针对兼证的灵活加减逻辑
    modifications: [{
        condition: String, // 变通场景：如“若伴咳喘”
        herbs: String      // 药材微调：如“加杏仁、款冬花”
    }]
}, {
    // 记录录入及最后修改的时间轨迹
    timestamps: true
});

module.exports = mongoose.model('Prescription', prescriptionSchema);
