/**
 * 推荐记录模型 (Recommendation Model)
 * 存储系统生成的智能推荐历史，包括用户症状、体质及推荐的方剂
 */
const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema({
    // 关联用户：可选（支持游客推荐）
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },
    // 输入症状列表
    symptoms: [{
        type: String,
        required: true
    }],
    // 评估出的体质
    constitution: {
        type: String,
        required: true,
        enum: ['平和质', '气虚质', '阳虚质', '阴虚质', '痰湿质', '湿热质', '血瘀质', '气郁质', '特禀质']
    },
    // 推荐结果列表
    recommendations: [{
        // 关联方剂模型
        prescription: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Prescription',
            required: true
        },
        // 方剂名称
        prescriptionName: {
            type: String,
            required: true
        },
        // 推荐得分 (0-100)
        score: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },
        // 排序排名
        rank: {
            type: Number,
            required: true,
            min: 1
        },
        // 推荐理由
        reason: {
            type: String,
            required: true
        }
    }],
    // 创建时间
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    // 仅记录创建时间，不记录更新时间
    timestamps: { createdAt: true, updatedAt: false }
});

// 创建索引以优化查询性能
recommendationSchema.index({ userId: 1 });
recommendationSchema.index({ createdAt: -1 });
recommendationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Recommendation', recommendationSchema);
