/**
 * 体质测评题目模型 (Question Model)
 * 
 * 职责描述：
 * 该模型存储了标准的中医体质辨析量表题目。
 * 它是系统进行“体质判定”算法的输入源，定义了每道题目的权重及其适配的体质倾向。
 * 
 * 数据结构说明：
 * 1. 【题目映射】：每个题目通过 constitutionType 锚定其对应的九种体质之一。
 * 2. 【分值标准】：options 数组定义了 1-5 分的选择梯度（如“从不”到“总是”）。
 * 3. 【权重平衡】：weight 字段允许在算法中对某些关键题目进行加权计算。
 */
const mongoose = require('mongoose');
const { STANDARD_CONSTITUTIONS } = require('../constants/tcm');

const questionSchema = new mongoose.Schema({
    // 题目全局唯一索引 ID
    id: {
        type: Number,
        required: true,
        unique: true
    },
    // 题目正文 (如：“你手脚发凉吗？”)
    question: {
        type: String,
        required: true
    },
    // 【算法绑定】：该题目属于哪种体质的维量指标
    constitutionType: {
        type: String,
        required: true,
        enum: STANDARD_CONSTITUTIONS
    },
    // 题目权重系数：用于在计算综合得分时进行偏置调整
    weight: {
        type: Number,
        default: 1.0
    },
    // 选项列表：通常为 5 级量表 (Likert scale)
    options: [{
        value: Number, // 选项分值 (如：1, 2, 3, 4, 5)
        label: String  // 选项描述 (如：没有、很少、有时、经常、总是)
    }]
}, {
    // 记录题目录入及最后修改时间
    timestamps: true
});

module.exports = mongoose.model('Question', questionSchema);
