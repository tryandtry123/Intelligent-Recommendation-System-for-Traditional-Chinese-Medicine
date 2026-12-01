/**
 * 问诊订单模型 (Order Model)
 *
 * 职责描述：
 * 承载平台商业化交易闭环的核心凭证，记录用户购买中医咨询/增值服务包的订单全生命周期。
 * 支持模拟支付状态机：pending(待支付) -> paid(已支付) -> refunded(已退款) / cancelled(已取消)。
 */
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    // 全局唯一订单编号
    orderNo: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    // 下单用户
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // 关联医师
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },
    // 支付成功后自动关联创建的问诊单
    consultation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Consultation',
        default: null
    },
    // 订单展示标题
    title: {
        type: String,
        required: true,
        trim: true
    },
    // 医师基础问诊费用快照（元）
    baseFee: {
        type: Number,
        required: true,
        min: 0
    },
    // 增值服务包编码：none(标准服务) / care_pack(深度辨证调理方案包)
    addonCode: {
        type: String,
        enum: ['none', 'care_pack'],
        default: 'none'
    },
    // 增值服务费快照（元）
    addonFee: {
        type: Number,
        default: 0,
        min: 0
    },
    // 订单实付总金额（元）
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    // 支付方式（演示环境模拟支付或公益免费）
    paymentMethod: {
        type: String,
        enum: ['wechat_mock', 'alipay_mock', 'free'],
        default: 'wechat_mock'
    },
    // 订单状态
    status: {
        type: String,
        enum: ['pending', 'paid', 'cancelled', 'refunded'],
        default: 'pending'
    },
    // 患者主诉快照，用于支付完成后直接开启问诊对话
    symptoms: {
        type: String,
        default: ''
    },
    // 转化归因来源（doctors / recommend / prescription / seasonal / recipe）
    source: {
        type: String,
        default: 'doctors'
    },
    paidAt: {
        type: Date
    },
    cancelledAt: {
        type: Date
    },
    refundedAt: {
        type: Date
    }
}, {
    timestamps: true
});

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', orderSchema);
