/**
 * 问诊模型 (Consultation Model)
 * 
 * 职责描述：
 * 该模型是系统的“虚拟诊室”。
 * 负责维护医患之间的实时咨询生命周期。
 * 
 * 数据结构特点：
 * 采用双层结构：
 * 1. 顶层：问诊单，记录参与者（user, doctor）、整体状态（status）及最终诊断建议。
 * 2. 入嵌层：messageSchema，记录聊天流中的每一条消息原文、发送者及媒体类型。
 */
const mongoose = require('mongoose');

/**
 * 消息明细 Schema
 * 持久化每一笔对话记录。
 */
const messageSchema = new mongoose.Schema({
    // 角色标识：发出此消息的是患者还是医生
    sender: {
        type: String,
        enum: ['user', 'doctor'],
        required: true
    },
    // 消息原文
    content: {
        type: String,
        required: true
    },
    // 媒体属性：支持纯文字、图片证据、以及医生开具的正式方剂引用
    type: {
        type: String,
        enum: ['text', 'image', 'prescription'],
        default: 'text'
    },
    // 发送时间锚点
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const consultationSchema = new mongoose.Schema({
    // 参与者：咨询人 (User)
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // 参与者：接诊医生 (Doctor)
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },
    // 【生命周期状态控制】：
    // pending: 用户发起咨询 -> active: 医生回复/服务中 -> completed: 咨询结束
    status: {
        type: String,
        enum: ['pending', 'active', 'completed', 'cancelled'],
        default: 'active'
    },
    // 患者主诉：用户在开启对话时填写的初步症状描述
    symptoms: {
        type: String,
        default: ''
    },
    // 对话流：采用数组形式入嵌 messageSchema 子文档，保证聊天记录读取的原子性
    messages: [messageSchema],
    // 医生结论：问诊结束后，医生填写的针对性建议或调理方案
    prescription: {
        type: String,
        default: ''
    },
    // 关联订单 ID（付费或免费记录统一归档）
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        default: null
    },
    // 本次问诊费用快照（元）
    fee: {
        type: Number,
        default: 0,
        min: 0
    },
    // 服务模式标识：ai_triage(AI 预问诊收集与健康指引) / doctor(真实医师接诊)
    serviceMode: {
        type: String,
        enum: ['ai_triage', 'doctor'],
        default: 'ai_triage'
    },
    // 增值服务包编码
    addonCode: {
        type: String,
        enum: ['none', 'care_pack'],
        default: 'none'
    },
    // 转化来源标记（direct / doctors / recommend / prescription / seasonal / recipe）
    source: {
        type: String,
        default: 'direct'
    },
    // 用户服务评价
    rating: {
        score: {
            type: Number,
            min: 1,
            max: 5
        },
        comment: {
            type: String,
            trim: true,
            maxlength: 500
        },
        tags: [{
            type: String
        }],
        ratedAt: {
            type: Date
        }
    },
    // 结单时间戳
    completedAt: {
        type: Date
    }
}, {
    // 自动记录问诊单的创建及更新轨迹
    timestamps: true
});

/**
 * 索引优化建议：
 * 1. 按用户检索历史问诊：用于“我的问诊”列表页，按时间倒序。
 * 2. 按医生检索活跃单：用于医生后台实时接诊提醒。
 */
consultationSchema.index({ user: 1, createdAt: -1 });
consultationSchema.index({ doctor: 1, status: 1 });

module.exports = mongoose.model('Consultation', consultationSchema);
