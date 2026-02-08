const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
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
        default: 0
    },
    avatar: {
        type: String,
        default: ''
    },
    introduction: {
        type: String,
        default: ''
    },
    consultationFee: {
        type: Number,
        default: 0  // 0 表示免费咨询
    },
    rating: {
        type: Number,
        default: 5.0,
        min: 0,
        max: 5
    },
    consultationCount: {
        type: Number,
        default: 0
    },
    isOnline: {
        type: Boolean,
        default: true
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    }
}, {
    timestamps: true
});

// 索引
doctorSchema.index({ specialties: 1 });
doctorSchema.index({ rating: -1 });
doctorSchema.index({ isOnline: 1, status: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
