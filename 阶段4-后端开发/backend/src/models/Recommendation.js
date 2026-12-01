/**
 * 推荐记录模型 (Recommendation Model)
 * 
 * 职责描述：
 * 该模型是智能推荐引擎的“履历表”。
 * 它持久化存储了每一次算法运行的输入（症状、体质）与输出（推荐方剂、匹配得分、排序）。
 * 
 * 应用场景：
 * 1. 【用户端】：展示“我的偏方推荐”历史。
 * 2. 【管理端】：分析系统推荐分布，用于算法调优。
 */
const mongoose = require('mongoose');
const { ALL_CONSTITUTIONS } = require('../constants/tcm');

const recommendationSchema = new mongoose.Schema({
    // 关联用户：支持登录用户持久化，同时也支持游客（null）模式
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },
    // 输入症状：算法运行时的标准化症状术语数组
    symptoms: [{
        type: String,
        required: true
    }],
    // 算法判定体质：推荐时的上下文基准
    constitution: {
        type: String,
        required: true,
        enum: ALL_CONSTITUTIONS
    },
    // 推荐结果集合：按匹配度降序排列
    recommendations: [{
        // 关联方剂主键
        prescription: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Prescription',
            required: true
        },
        // 冗余存储方剂名称，避免频繁跨集合 Join
        prescriptionName: {
            type: String,
            required: true
        },
        // 匹配得分：0-100，反映药证相符的程度
        score: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },
        // 本次推荐中的席位排名
        rank: {
            type: Number,
            required: true,
            min: 1
        },
        // 专家推荐理由：解析“药-证”对应关系的逻辑说明
        reason: {
            type: String,
            required: true
        }
    }],
    // 记录生成时间
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    // 记录类数据通常是“只增不改”，故仅保留创建时间。
    timestamps: { createdAt: true, updatedAt: false }
});

// 【性能优化】：创建复合索引，加速“按用户查询最新 10 条历史”的高频交互场景
recommendationSchema.index({ userId: 1 });
recommendationSchema.index({ createdAt: -1 });
recommendationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Recommendation', recommendationSchema);
