const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    sender: {
        type: String,
        enum: ['user', 'doctor'],
        required: true
    },
    content: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['text', 'image', 'prescription'],
        default: 'text'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const consultationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'active', 'completed', 'cancelled'],
        default: 'active'
    },
    // 用户描述的症状
    symptoms: {
        type: String,
        default: ''
    },
    // 聊天消息
    messages: [messageSchema],
    // 医生给出的处方/建议
    prescription: {
        type: String,
        default: ''
    },
    // 问诊结束时间
    completedAt: {
        type: Date
    }
}, {
    timestamps: true
});

// 索引
consultationSchema.index({ user: 1, createdAt: -1 });
consultationSchema.index({ doctor: 1, status: 1 });

module.exports = mongoose.model('Consultation', consultationSchema);
