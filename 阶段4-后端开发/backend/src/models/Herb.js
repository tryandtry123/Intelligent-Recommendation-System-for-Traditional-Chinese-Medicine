/**
 * 中药材模型 (Herb Model)
 * 
 * 职责描述：
 * 该模型是系统的“本草纲目”数字化引擎。
 * 它存储单味中药材的核心药性数据，是构建方剂 (`Prescription`) 的基础原子单位。
 * 
 * 数据建模逻辑：
 * 1. 【性味体系】：通过 properties (气) 和 taste (味) 深度模拟中医“四气五味”理论。
 * 2. 【归经模型】：使用 meridians 数组记录药物对人体十二经络的针对性作用力。
 * 3. 【临床指引】：涵盖用法用量 (dosage) 与禁忌 (contraindications)，确保医学严谨性。
 */
const mongoose = require('mongoose');

const herbSchema = new mongoose.Schema({
    // 药材标准名称 (如：人参)
    name: {
        type: String,
        required: [true, '药材名称是必填项'],
        unique: true,
        trim: true
    },
    // 检索拼音：用于拼音首字母搜索及排序
    pinyin: {
        type: String,
        required: [true, '拼音是必填项'],
        trim: true,
        lowercase: true
    },
    // 通俗别名：存储该药材在不同地区的习惯叫法 (如：土精)
    alias: [{
        type: String,
        trim: true
    }],
    // 【核心药性】：中医“四气”理论 (寒、热、温、凉、平)
    properties: {
        type: String,
        required: [true, '药性是必填项'],
        enum: ['温', '寒', '热', '凉', '平', '微温', '微寒', '微凉', '大热', '大寒']
    },
    // 【核心药性】：中医“五味”理论 (酸、苦、甘、辛、咸)
    taste: {
        type: String,
        required: [true, '药味是必填项']
    },
    // 【归经体系】：标记药物作用的主要脏腑经络
    meridians: [{
        type: String,
        required: true
    }],
    // 主要功效 (如：大补元气，复脉固脱)
    functions: {
        type: String,
        required: [true, '功效是必填项']
    },
    // 【临床主治】：针对的具体病症列表
    indications: {
        type: String,
        required: [true, '主治是必填项']
    },
    // 标准用法用量指引
    dosage: {
        type: String,
        required: [true, '用法用量是必填项']
    },
    // 【安全性提示】：配伍禁忌或特殊人群禁用说明
    contraindications: {
        type: String,
        default: ''
    },
    // 药材外观/标本图片
    imageUrl: {
        type: String,
        default: ''
    },
    // 补充学术说明或考证资料
    description: {
        type: String,
        default: ''
    }
}, {
    // 自动记录词条录入及修改时间
    timestamps: true
});

module.exports = mongoose.model('Herb', herbSchema);
