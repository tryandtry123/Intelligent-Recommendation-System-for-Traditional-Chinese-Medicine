const mongoose = require('mongoose');

const doctorApplicationSchema = new mongoose.Schema({
    // 基本信息
    name: {
        type: String,
        required: true,
        trim: true
    },
    title: {
        type: String,
        required: true,
        enum: ['主任医师', '副主任医师', '主治医师', '住院医师', '中医师']
    },
    hospital: {
        type: String,
        required: true
    },
    department: {
        type: String,
        default: '中医科'
    },
    specialties: [{
        type: String
    }],
    experience: {
        type: Number,
        required: true,
        min: 0
    },
    introduction: {
        type: String,
        required: true,
        minlength: 50
    },

    // 联系信息
    phone: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },

    // 资质信息
    licenseNumber: {
        type: String,
        required: true,
        unique: true
    },

    // 问诊设置
    consultationFee: {
        type: Number,
        default: 0
    },

    // 审核状态
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    reviewNote: {
        type: String,
        default: ''
    },
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    reviewedAt: {
        type: Date
    }
}, {
    timestamps: true
});

// 索引
doctorApplicationSchema.index({ status: 1, createdAt: -1 });
doctorApplicationSchema.index({ licenseNumber: 1 }, { unique: true });

module.exports = mongoose.model('DoctorApplication', doctorApplicationSchema);
