/**
 * 问诊管理控制器 (Consultation Controller)
 * 负责问诊的创建、消息发送和结束
 */
const Consultation = require('../models/Consultation');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');

/**
 * 发起问诊
 * @route POST /api/doctors/consultations
 */
exports.createConsultation = asyncHandler(async (req, res) => {
    const { doctorId, symptoms } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
        return res.status(404).json({ success: false, message: '医生不存在' });
    }

    const consultation = await Consultation.create({
        user: req.user._id,
        doctor: doctorId,
        symptoms,
        status: 'active',
        messages: [{
            sender: 'user',
            content: symptoms || '您好，我想咨询一下',
            type: 'text'
        }]
    });

    // 增加医生问诊次数
    await Doctor.findByIdAndUpdate(doctorId, {
        $inc: { consultationCount: 1 }
    });

    // 模拟医生自动回复
    setTimeout(async () => {
        try {
            const autoReply = {
                sender: 'doctor',
                content: `您好，我是${doctor.name}${doctor.title}。感谢您的信任！请详细描述您的症状，包括：\n1. 主要不适症状\n2. 症状持续时间\n3. 是否有其他伴随症状\n\n我会根据您的情况给出专业建议。`,
                type: 'text'
            };
            await Consultation.findByIdAndUpdate(consultation._id, {
                $push: { messages: autoReply }
            });
        } catch (err) {
            console.error('自动回复失败:', err);
        }
    }, 2000);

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
        .populate('doctor', 'name title avatar hospital specialties')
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
        .populate('doctor', 'name title avatar hospital specialties')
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

    const consultation = await Consultation.findOne({
        _id: req.params.id,
        user: req.user._id,
        status: 'active'
    }).populate('doctor');

    if (!consultation) {
        return res.status(404).json({ success: false, message: '问诊记录不存在或已结束' });
    }

    consultation.messages.push({ sender: 'user', content, type });
    await consultation.save();

    // 模拟医生回复
    setTimeout(async () => {
        try {
            const doctor = consultation.doctor;
            const replies = [
                `根据您描述的症状，我初步判断可能与${doctor.specialties[0] || '体质失调'}有关。建议您注意以下几点：\n1. 保持充足睡眠\n2. 饮食清淡，避免辛辣油腻\n3. 适当运动`,
                `您的情况我了解了。从中医角度来看，这可能是气血不和的表现。我建议您：\n1. 可以尝试服用一些益气养血的食疗方\n2. 避免熬夜和情绪波动\n3. 如症状持续，建议到医院做进一步检查`,
                `感谢您的详细描述。根据我的临床经验，您的症状属于常见情况，不必过于担心。建议：\n1. 调整作息规律\n2. 适当进行穴位按摩\n3. 配合药膳调理`
            ];
            const randomReply = replies[Math.floor(Math.random() * replies.length)];

            await Consultation.findByIdAndUpdate(consultation._id, {
                $push: {
                    messages: {
                        sender: 'doctor',
                        content: randomReply,
                        type: 'text'
                    }
                }
            });
        } catch (err) {
            console.error('模拟回复失败:', err);
        }
    }, 3000 + Math.random() * 5000);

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
        return res.status(404).json({ success: false, message: '问诊记录不存在' });
    }

    res.json({ success: true, message: '问诊已结束' });
});
