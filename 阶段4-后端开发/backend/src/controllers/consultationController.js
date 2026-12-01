/**
 * 问诊管理控制器 (Consultation Controller)
 *
 * 职责描述：
 * 负责维护“AI 预问诊 / 医患对话”的生命周期。
 * 包含问诊的创建（支持关联付费订单）、消息流转、AI 预问诊上下文回复及服务评价闭环。
 */
const Consultation = require('../models/Consultation');
const Doctor = require('../models/Doctor');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');

/**
 * 构建带明显身份标识的 AI 预问诊回复
 * 根据患者描述与主诉关键词给出结构化预问诊提示，避免完全随机的模板回复。
 */
const buildAiPreTriageReply = (doctor, messageContent = '', symptoms = '', addonCode = 'none') => {
    const combinedText = `${symptoms} ${messageContent}`;
    const specialty = doctor.specialties?.[0] || '中医体质调理';

    let focusAdvice = `结合您提到的不适，从中医辨证角度初步整理了以下关注点（待 ${doctor.name}${doctor.title} 进一步复核）：\n1. 建议补充舌苔颜色与厚腻情况（如淡白、偏红、苔黄腻等）\n2. 关注二便、睡眠与饮食胃口变化\n3. 日常注意作息规律、饮食清淡，避免生冷辛辣`;

    if (/失眠|睡不好|多梦|入睡|焦虑/.test(combinedText)) {
        focusAdvice = `针对您反馈的睡眠/情绪困扰，建议重点补充以下信息以便心神辨证：\n1. 表现为入睡困难、易醒多梦还是早醒？\n2. 是否伴随心悸、口苦烦躁或神疲乏力？\n3. 日常调护可先尝试睡前温水泡脚、减少晚间蓝光刺激，忌浓茶咖啡`;
    } else if (/胃|脾胃|腹胀|拉肚子|腹泻|便秘|反酸|食少/.test(combinedText)) {
        focusAdvice = `针对您描述的脾胃消化相关症状，预问诊重点采集：\n1. 腹胀/疼痛是在饭前还是饭后加重？喜暖喜按还是拒按？\n2. 大便性状（溏薄、黏滞还是干结）及每日次数？\n3. 饮食调护建议少食多餐、忌生冷肥甘，可配合顺时针温和揉腹`;
    } else if (/怕冷|手脚凉|冰凉|阳虚|畏寒/.test(combinedText)) {
        focusAdvice = `针对畏寒肢冷类表现，预问诊建议进一步确认：\n1. 怕冷是局部（手足/腰膝）还是全身？是否伴随夜尿频多或精神不振？\n2. 平素是否容易受凉腹泻？\n3. 日常宜注意腰腹与足部保暖，饮食可选温性食材（如生姜、山药、大枣）`;
    } else if (/上火|口干|口苦|盗汗|阴虚|潮热/.test(combinedText)) {
        focusAdvice = `针对内热或阴液不足相关表现，建议进一步补充：\n1. 口干是否喜冷饮？有无手足心热或夜间盗汗？\n2. 小便是否偏黄、大便是否偏干？\n3. 日常建议保持充足饮水与规律作息，避免熬夜及煎炸辛辣食物`;
    } else if (/月经|痛经|经期|妇科/.test(combinedText)) {
        focusAdvice = `针对妇科经期调理需求，预问诊建议补充以下关键信息：\n1. 周期是否规律、经量偏多或偏少、颜色与血块情况？\n2. 痛经多发生在经前、经期还是经后？热敷是否缓解？\n3. 经期前后注意腹部保暖与情绪舒畅，避免涉水受寒`;
    } else if (/湿疹|痘|痤疮|皮肤|瘙痒/.test(combinedText)) {
        focusAdvice = `针对皮肤相关困扰，预问诊建议进一步描述：\n1. 皮损部位、形态（红斑、丘疹、渗出还是干燥脱屑）及瘙痒程度？\n2. 是否受季节变化、饮食海鲜牛羊或熬夜影响加重？\n3. 日常注意温和清洁与保湿，减少高糖高油及发物摄入`;
    }

    const packNote = addonCode === 'care_pack'
        ? '\n\n[深度辨证调理方案包已生效] 系统已自动为您汇总主诉档案，问诊结束后可在“我的问诊”中查看完整记录与评价。'
        : '';

    return `【AI 预问诊助手】（${doctor.name} · ${specialty}方向）\n${focusAdvice}${packNote}\n\n注：当前为 AI 预问诊收集与健康指引模式，仅供健康咨询参考，不替代执业医师线下面诊及正式处方。`;
};

/**
 * 共享内部方法：创建问诊记录并触发 AI 预问诊首条问候
 * 同时被 orderController.payOrder 与 consultationController.createConsultation 调用。
 */
const createConsultationRecord = async ({
    userId,
    doctor,
    symptoms = '',
    orderId = null,
    fee = 0,
    source = 'direct',
    addonCode = 'none'
}) => {
    const cleanSymptoms = (symptoms || '').trim() || '您好，我想咨询一下调理建议';

    const consultation = await Consultation.create({
        user: userId,
        doctor: doctor._id,
        order: orderId,
        fee,
        serviceMode: 'ai_triage',
        source,
        addonCode,
        symptoms: cleanSymptoms,
        status: 'active',
        messages: [{
            sender: 'user',
            content: cleanSymptoms,
            type: 'text'
        }]
    });

    await Doctor.findByIdAndUpdate(doctor._id, {
        $inc: { consultationCount: 1 }
    });

    // 2 秒后发送明确标识的 AI 预问诊欢迎与资料收集消息
    setTimeout(async () => {
        try {
            const packTip = addonCode === 'care_pack'
                ? '\n您已选购【深度辨证调理方案包】，我将为您更细致地梳理症状脉络。'
                : '';
            const autoReply = {
                sender: 'doctor',
                content: `【AI 预问诊助手】您好，我是 ${doctor.name}${doctor.title} 的智能预问诊助手。我已收到您的主诉信息：${packTip}\n\n为方便后续更精准的辨证分析，请继续补充：\n1. 症状持续了多久？是否有明显诱因？\n2. 目前二便、睡眠、食欲及寒热感受如何？\n3. 是否有药物过敏史、慢病史或处于孕期/哺乳期？\n\n（温馨提示：当前为 AI 预问诊演示与资料收集模式，建议内容仅作健康参考。）`,
                type: 'text'
            };
            await Consultation.findByIdAndUpdate(consultation._id, {
                $push: { messages: autoReply }
            });
        } catch (err) {
            console.error('AI 预问诊自动回复失败:', err);
        }
    }, 2000);

    return consultation;
};

exports.createConsultationRecord = createConsultationRecord;

/**
 * 发起问诊
 * - 若传入 orderId：校验已支付订单并激活问诊
 * - 若未传入 orderId 且医生为付费医生：返回 402 提示先下单支付
 * - 若为免费义诊医生：自动生成免费已支付订单并创建问诊
 * @route POST /api/doctors/consultations
 */
exports.createConsultation = asyncHandler(async (req, res) => {
    const { doctorId, symptoms, orderId, source = 'doctors' } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || doctor.status !== 'active') {
        return res.status(404).json({ success: false, message: '医生不存在或暂不可接诊' });
    }

    if (orderId) {
        const order = await Order.findOne({
            _id: orderId,
            user: req.user._id,
            doctor: doctorId
        });

        if (!order) {
            return res.status(404).json({ success: false, message: '关联订单不存在' });
        }
        if (order.status !== 'paid') {
            return res.status(402).json({
                success: false,
                message: '请先完成订单支付后再开启问诊',
                requiresPayment: true,
                orderId: order._id
            });
        }
        if (order.consultation) {
            const existingConsultation = await Consultation.findById(order.consultation);
            return res.json({
                success: true,
                data: existingConsultation,
                message: '已为您进入该订单关联的问诊室'
            });
        }

        const consultation = await createConsultationRecord({
            userId: req.user._id,
            doctor,
            symptoms: symptoms || order.symptoms,
            orderId: order._id,
            fee: order.amount,
            source: order.source || source,
            addonCode: order.addonCode || 'none'
        });

        order.consultation = consultation._id;
        await order.save();

        return res.json({
            success: true,
            data: consultation,
            message: '问诊已创建'
        });
    }

    const baseFee = Number(doctor.consultationFee || 0);
    if (baseFee > 0) {
        return res.status(402).json({
            success: false,
            message: `该医师单次问诊费为 ¥${baseFee}，请先下单支付后开启咨询`,
            requiresPayment: true
        });
    }

    // 免费义诊：同步生成一条 ¥0 已支付订单，保证订单中心与问诊记录一致
    const orderNo = `TCM${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;
    const freeOrder = await Order.create({
        orderNo,
        user: req.user._id,
        doctor: doctor._id,
        title: `${doctor.name}（${doctor.title}）AI 预问诊（公益义诊）`,
        baseFee: 0,
        addonCode: 'none',
        addonFee: 0,
        amount: 0,
        paymentMethod: 'free',
        status: 'paid',
        symptoms: (symptoms || '').trim(),
        source,
        paidAt: new Date()
    });

    const consultation = await createConsultationRecord({
        userId: req.user._id,
        doctor,
        symptoms,
        orderId: freeOrder._id,
        fee: 0,
        source,
        addonCode: 'none'
    });

    freeOrder.consultation = consultation._id;
    await freeOrder.save();

    res.json({
        success: true,
        data: consultation,
        message: '问诊已创建'
    });
});

/**
 * 获取我的问诊列表
 * @route GET /api/doctors/consultations/my
 */
exports.getMyConsultations = asyncHandler(async (req, res) => {
    const consultations = await Consultation.find({ user: req.user._id })
        .populate('doctor', 'name title avatar hospital specialties consultationFee isOnline')
        .populate('order', 'orderNo amount status paymentMethod addonCode paidAt')
        .sort({ createdAt: -1 })
        .lean();

    res.json({ success: true, data: consultations });
});

/**
 * 获取问诊详情
 * @route GET /api/doctors/consultations/:id
 */
exports.getConsultationById = asyncHandler(async (req, res) => {
    const consultation = await Consultation.findOne({
        _id: req.params.id,
        user: req.user._id
    })
        .populate('doctor', 'name title avatar hospital specialties consultationFee isOnline')
        .populate('order', 'orderNo amount status paymentMethod addonCode paidAt')
        .lean();

    if (!consultation) {
        return res.status(404).json({ success: false, message: '问诊记录不存在' });
    }

    res.json({ success: true, data: consultation });
});

/**
 * 发送消息
 * @route POST /api/doctors/consultations/:id/messages
 */
exports.sendMessage = asyncHandler(async (req, res) => {
    const { content, type = 'text' } = req.body;

    if (!content || !String(content).trim()) {
        return res.status(400).json({ success: false, message: '消息内容不能为空' });
    }

    const consultation = await Consultation.findOne({
        _id: req.params.id,
        user: req.user._id,
        status: 'active'
    }).populate('doctor');

    if (!consultation) {
        return res.status(404).json({ success: false, message: '问诊记录不存在或已结束' });
    }

    consultation.messages.push({ sender: 'user', content: String(content).trim(), type });
    await consultation.save();

    setTimeout(async () => {
        try {
            const replyContent = buildAiPreTriageReply(
                consultation.doctor,
                content,
                consultation.symptoms,
                consultation.addonCode
            );

            await Consultation.findByIdAndUpdate(consultation._id, {
                $push: {
                    messages: {
                        sender: 'doctor',
                        content: replyContent,
                        type: 'text'
                    }
                }
            });
        } catch (err) {
            console.error('AI 预问诊回复失败:', err);
        }
    }, 2500 + Math.random() * 2500);

    res.json({ success: true, message: '消息已发送' });
});

/**
 * 结束问诊
 * @route POST /api/doctors/consultations/:id/complete
 */
exports.completeConsultation = asyncHandler(async (req, res) => {
    const consultation = await Consultation.findOneAndUpdate(
        {
            _id: req.params.id,
            user: req.user._id,
            status: 'active'
        },
        {
            status: 'completed',
            completedAt: new Date()
        },
        { new: true }
    );

    if (!consultation) {
        return res.status(404).json({ success: false, message: '问诊记录不存在或已结束' });
    }

    res.json({ success: true, data: consultation, message: '问诊已结束' });
});

/**
 * 提交问诊评价并更新医师综合评分
 * @route POST /api/doctors/consultations/:id/rate
 */
exports.rateConsultation = asyncHandler(async (req, res) => {
    const { score, comment = '', tags = [] } = req.body;
    const numericScore = Number(score);

    if (!Number.isFinite(numericScore) || numericScore < 1 || numericScore > 5) {
        return res.status(400).json({ success: false, message: '请选择 1 到 5 星的有效评分' });
    }

    const consultation = await Consultation.findOne({
        _id: req.params.id,
        user: req.user._id
    }).populate('doctor');

    if (!consultation) {
        return res.status(404).json({ success: false, message: '问诊记录不存在' });
    }
    if (consultation.status !== 'completed') {
        return res.status(400).json({ success: false, message: '请先结束问诊后再进行服务评价' });
    }
    if (consultation.rating && consultation.rating.ratedAt) {
        return res.status(400).json({ success: false, message: '该问诊已完成评价，感谢您的反馈' });
    }

    consultation.rating = {
        score: Math.round(numericScore),
        comment: String(comment || '').trim().slice(0, 500),
        tags: Array.isArray(tags) ? tags.map(t => String(t).trim()).filter(Boolean).slice(0, 6) : [],
        ratedAt: new Date()
    };
    await consultation.save();

    let updatedRating = consultation.doctor?.rating || 5.0;
    if (consultation.doctor) {
        const priorWeight = Math.min(Math.max((consultation.doctor.consultationCount || 1) - 1, 0), 20);
        const rawRating = ((consultation.doctor.rating || 5.0) * priorWeight + numericScore) / (priorWeight + 1);
        updatedRating = Math.min(5, Math.max(1, Number(rawRating.toFixed(1))));
        await Doctor.findByIdAndUpdate(consultation.doctor._id, { rating: updatedRating });
    }

    res.json({
        success: true,
        message: '评价提交成功，感谢您的反馈',
        data: {
            rating: consultation.rating,
            doctorRating: updatedRating
        }
    });
});
