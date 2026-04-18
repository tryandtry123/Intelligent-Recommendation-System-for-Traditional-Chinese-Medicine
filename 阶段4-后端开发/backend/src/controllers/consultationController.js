/**
 * 问诊管理控制器 (Consultation Controller)
 * 
 * 职责描述：
 * 负责维护“医患实时对话”的生命周期。
 * 包含问诊的初始化、消息流转、以及医生自动/模拟回复逻辑，提供类似微信聊天的交互体验。
 */
const Consultation = require('../models/Consultation');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');

/**
 * 发起问诊
 * 逻辑：创建记录 -> 更新医生接诊量 -> 触发 2 秒后的延迟“医生自动接诊”回复
 * @route POST /api/doctors/consultations
 */
exports.createConsultation = asyncHandler(async (req, res) => {
    const { doctorId, symptoms } = req.body;

    // 1. 验证目标医生是否存在
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
        return res.status(404).json({ success: false, message: '医生不存在' });
    }

    // 2. 创建核心问诊文档，首条消息默认为用户的症状描述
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

    // 3. 异步更新统计数据：增加该医生的累计咨询数
    await Doctor.findByIdAndUpdate(doctorId, {
        $inc: { consultationCount: 1 }
    });

    // 4. [UX 优化]：模拟医生 2 秒后自动回复，模拟真实接诊感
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
 * 功能：展示用户所有的历史咨询概览。
 * @route GET /api/doctors/consultations/my
 */
exports.getMyConsultations = asyncHandler(async (req, res) => {
    // 按照创建时间倒序排列，优先展示最新的对话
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
        user: req.user._id // 越权防御：确保只能查看自己的记录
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
 * 流程：保存用户消息 -> 随机触发 3-8 秒后的医生模拟回复
 * @route POST /api/doctors/consultations/:id/messages
 */
exports.sendMessage = asyncHandler(async (req, res) => {
    const { content, type = 'text' } = req.body;

    // 1. 寻找活跃状态下的问诊单
    const consultation = await Consultation.findOne({
        _id: req.params.id,
        user: req.user._id,
        status: 'active'
    }).populate('doctor');

    if (!consultation) {
        return res.status(404).json({ success: false, message: '问诊记录不存在或已结束' });
    }

    // 2. 存入用户消息
    consultation.messages.push({ sender: 'user', content, type });
    await consultation.save();

    // 3. [UX 优化]：随机延时回复，增强真实感
    setTimeout(async () => {
        try {
            const doctor = consultation.doctor;
            // 预定义的专家语料池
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
    }, 3000 + Math.random() * 5000); // 3-8秒随机时间，更像真人打字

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
            status: 'completed', // 标记为已完成
            completedAt: new Date()
        },
        { new: true }
    );

    if (!consultation) {
        return res.status(404).json({ success: false, message: '问诊记录不存在' });
    }

    res.json({ success: true, message: '问诊已结束' });
});
