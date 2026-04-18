/**
 * 医生入驻申请模型 (Doctor Application Model)
 * 
 * 职责描述：
 * 该模型是平台的“资格审核门哨”。
 * 负责临时存储意向加盟医师的背景资料、执业证书信息及个人诉求，支持管理员进行离线审核。
 * 
 * 业务流程：
 * 1. 【提交阶段】：医师填写申请，licenseNumber (执业证号) 作为唯一性标识防止重复申请。
 * 2. 【评审阶段】：管理员通过 reviewNote 记录驳回原因或入驻建议。
 * 3. 【归档阶段】：审核通过后，数据将被转录至 `Doctor` 正式模型，并将此记录标记为 approved。
 */
const mongoose = require('mongoose');

const doctorApplicationSchema = new mongoose.Schema({
    // 【基本信息】：用于初始化未来的医师档案
    name: {
        type: String,
        required: true,
        trim: true
    },
    // 专业技术职称枚举：需符合国家卫生标准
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
    // 自我阐述：用于辅助审核，设置了最小字数限制以确保证据充分
    introduction: {
        type: String,
        required: true,
        minlength: 50
    },

    // 【通讯录】：审核结果将通过这些渠道反馈给申请人
    phone: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },

    // 【核心资质】：法律层面的准入依据
    licenseNumber: {
        type: String,
        required: true,
        unique: true // 全局唯一索引：防止一证多投或重复入驻
    },

    // 期望的咨询资费设定
    consultationFee: {
        type: Number,
        default: 0
    },

    // 【审核流管理字段】
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    // 审核批注：拒绝时填写的具体理由
    reviewNote: {
        type: String,
        default: ''
    },
    // 负责本次审批的管理员 ID
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    // 审批动作发生的具体时间
    reviewedAt: {
        type: Date
    }
}, {
    // 自动记录申请发起及处理的时间线
    timestamps: true
});

/**
 * 索引策略：
 * 1. 组合索引: 帮助管理员快速筛选待处理 (pending) 申请。
 * 2. 唯一索引: 严格保障 licenseNumber 的真实性和唯一性。
 */
doctorApplicationSchema.index({ status: 1, createdAt: -1 });
doctorApplicationSchema.index({ licenseNumber: 1 }, { unique: true });

module.exports = mongoose.model('DoctorApplication', doctorApplicationSchema);
