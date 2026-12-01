/**
 * 订单与模拟支付控制器 (Order Controller)
 *
 * 职责描述：
 * 管理问诊订单创建、模拟收银台支付（微信/支付宝/公益免单）、取消及模拟退款流程。
 * 所有价格均由服务端根据 Doctor.consultationFee 与固定服务包目录计算，防止客户端篡改金额。
 */
const Order = require('../models/Order');
const Doctor = require('../models/Doctor');
const Consultation = require('../models/Consultation');
const asyncHandler = require('../utils/asyncHandler');
const { createConsultationRecord } = require('./consultationController');

const ADDON_CATALOG = {
    none: { code: 'none', label: '标准 AI 预问诊', fee: 0 },
    care_pack: { code: 'care_pack', label: '深度辨证调理方案包', fee: 19.9 }
};

const generateOrderNo = () => `TCM${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;

/**
 * 创建问诊订单
 * @route POST /api/orders
 */
exports.createOrder = asyncHandler(async (req, res) => {
    const { doctorId, symptoms = '', addonCode = 'none', source = 'doctors' } = req.body;

    if (!doctorId) {
        return res.status(400).json({ success: false, message: '请选择需要咨询的医师' });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || doctor.status !== 'active') {
        return res.status(404).json({ success: false, message: '医师不存在或暂不可服务' });
    }

    const addon = ADDON_CATALOG[addonCode] || ADDON_CATALOG.none;
    const baseFee = Number(doctor.consultationFee || 0);
    const amount = Number((baseFee + addon.fee).toFixed(2));
    const titleSuffix = addon.code === 'care_pack' ? '（含深度调理方案包）' : '';

    const order = await Order.create({
        orderNo: generateOrderNo(),
        user: req.user._id,
        doctor: doctor._id,
        title: `${doctor.name}（${doctor.title}）AI 预问诊${titleSuffix}`,
        baseFee,
        addonCode: addon.code,
        addonFee: addon.fee,
        amount,
        paymentMethod: amount === 0 ? 'free' : 'wechat_mock',
        status: 'pending',
        symptoms: String(symptoms || '').trim(),
        source: String(source || 'doctors').slice(0, 32)
    });

    const populated = await Order.findById(order._id)
        .populate('doctor', 'name title hospital avatar specialties consultationFee isOnline')
        .lean();

    res.status(201).json({
        success: true,
        message: '订单已创建',
        data: populated
    });
});

/**
 * 获取当前用户订单列表
 * @route GET /api/orders/my
 */
exports.getMyOrders = asyncHandler(async (req, res) => {
    const { status } = req.query;
    const query = { user: req.user._id };

    if (status && ['pending', 'paid', 'cancelled', 'refunded'].includes(status)) {
        query.status = status;
    }

    const orders = await Order.find(query)
        .populate('doctor', 'name title hospital avatar consultationFee isOnline')
        .populate('consultation', 'status rating createdAt completedAt')
        .sort({ createdAt: -1 })
        .lean();

    res.json({ success: true, data: orders });
});

/**
 * 获取订单详情
 * @route GET /api/orders/:id
 */
exports.getOrderById = asyncHandler(async (req, res) => {
    const order = await Order.findOne({
        _id: req.params.id,
        user: req.user._id
    })
        .populate('doctor', 'name title hospital avatar specialties consultationFee isOnline')
        .populate('consultation', 'status rating createdAt completedAt')
        .lean();

    if (!order) {
        return res.status(404).json({ success: false, message: '订单不存在' });
    }

    res.json({ success: true, data: order });
});

/**
 * 模拟支付订单并自动创建/激活 AI 预问诊会话
 * @route POST /api/orders/:id/pay
 */
exports.payOrder = asyncHandler(async (req, res) => {
    const { paymentMethod = 'wechat_mock' } = req.body;

    const existing = await Order.findOne({
        _id: req.params.id,
        user: req.user._id
    });

    if (!existing) {
        return res.status(404).json({ success: false, message: '订单不存在' });
    }
    if (existing.status !== 'pending') {
        return res.status(400).json({ success: false, message: '当前订单状态不可支付' });
    }

    if (existing.amount > 0 && !['wechat_mock', 'alipay_mock'].includes(paymentMethod)) {
        return res.status(400).json({ success: false, message: '请选择有效的模拟支付方式' });
    }

    const effectiveMethod = existing.amount === 0 ? 'free' : paymentMethod;
    const paidOrder = await Order.findOneAndUpdate(
        { _id: existing._id, user: req.user._id, status: 'pending' },
        {
            $set: {
                status: 'paid',
                paymentMethod: effectiveMethod,
                paidAt: new Date()
            }
        },
        { new: true }
    );

    if (!paidOrder) {
        return res.status(409).json({ success: false, message: '订单已被处理，请刷新后重试' });
    }

    const doctor = await Doctor.findById(paidOrder.doctor);
    if (!doctor) {
        return res.status(404).json({ success: false, message: '关联医师不存在' });
    }

    const consultation = await createConsultationRecord({
        userId: req.user._id,
        doctor,
        symptoms: paidOrder.symptoms,
        orderId: paidOrder._id,
        fee: paidOrder.amount,
        source: paidOrder.source,
        addonCode: paidOrder.addonCode
    });

    paidOrder.consultation = consultation._id;
    await paidOrder.save();

    const populatedOrder = await Order.findById(paidOrder._id)
        .populate('doctor', 'name title hospital avatar consultationFee isOnline')
        .lean();

    res.json({
        success: true,
        message: existing.amount === 0 ? '已确认义诊订单并开启 AI 预问诊' : '模拟支付成功，已为您开启 AI 预问诊',
        data: {
            order: populatedOrder,
            consultation
        }
    });
});

/**
 * 取消待支付订单
 * @route POST /api/orders/:id/cancel
 */
exports.cancelOrder = asyncHandler(async (req, res) => {
    const order = await Order.findOneAndUpdate(
        { _id: req.params.id, user: req.user._id, status: 'pending' },
        { $set: { status: 'cancelled', cancelledAt: new Date() } },
        { new: true }
    );

    if (!order) {
        return res.status(400).json({ success: false, message: '订单不存在或当前状态不可取消' });
    }

    res.json({ success: true, data: order, message: '订单已取消' });
});

/**
 * 模拟退款（演示闭环）
 * @route POST /api/orders/:id/refund
 */
exports.refundOrder = asyncHandler(async (req, res) => {
    const order = await Order.findOne({
        _id: req.params.id,
        user: req.user._id,
        status: 'paid'
    });

    if (!order) {
        return res.status(400).json({ success: false, message: '仅已支付订单支持申请退款' });
    }

    if (order.consultation) {
        const consultation = await Consultation.findById(order.consultation);
        if (consultation && consultation.status === 'completed' && consultation.rating?.ratedAt) {
            return res.status(400).json({ success: false, message: '已完结并评价的服务订单不支持自助退款' });
        }
        if (consultation && consultation.status === 'active') {
            consultation.status = 'cancelled';
            await consultation.save();
        }
    }

    order.status = 'refunded';
    order.refundedAt = new Date();
    await order.save();

    res.json({ success: true, data: order, message: '模拟退款已完成' });
});
