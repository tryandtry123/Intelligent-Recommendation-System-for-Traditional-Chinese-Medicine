const express = require('express');
const router = express.Router();
const Doctor = require('../models/Doctor');
const Consultation = require('../models/Consultation');
const { protect: auth } = require('../middleware/auth');

// 获取医生列表
router.get('/', async (req, res) => {
    try {
        const { specialty, sortBy = 'rating' } = req.query;

        let query = { status: 'active' };
        if (specialty) {
            query.specialties = specialty;
        }

        let sortOption = {};
        if (sortBy === 'rating') {
            sortOption = { rating: -1, consultationCount: -1 };
        } else if (sortBy === 'consultations') {
            sortOption = { consultationCount: -1 };
        } else if (sortBy === 'experience') {
            sortOption = { experience: -1 };
        }

        const doctors = await Doctor.find(query)
            .sort(sortOption)
            .lean();

        res.json({
            success: true,
            data: doctors
        });
    } catch (error) {
        console.error('获取医生列表失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// ============ 医生入驻申请（需要放在 /:id 路由之前） ============
const DoctorApplication = require('../models/DoctorApplication');

// 获取申请列表（管理员）
router.get('/applications', auth, async (req, res) => {
    try {
        console.log('获取申请列表 - 用户:', req.user?._id, '角色:', req.user?.role);

        // 验证管理员权限
        if (!req.user || req.user.role !== 'admin') {
            console.log('无权限访问申请列表');
            return res.status(403).json({ success: false, message: '无权限' });
        }

        const { status = 'pending' } = req.query;
        console.log('查询状态:', status);

        const query = status === 'all' ? {} : { status };
        const applications = await DoctorApplication.find(query)
            .sort({ createdAt: -1 })
            .lean();

        console.log('找到申请数:', applications.length);
        res.json({ success: true, data: applications });
    } catch (error) {
        console.error('获取申请列表失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// 获取医生详情（必须放在 /applications 路由之后）
router.get('/:id', async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.params.id).lean();
        if (!doctor) {
            return res.status(404).json({ success: false, message: '医生不存在' });
        }
        res.json({ success: true, data: doctor });
    } catch (error) {
        console.error('获取医生详情失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// 发起问诊
router.post('/consultations', auth, async (req, res) => {
    try {
        const { doctorId, symptoms } = req.body;

        // 验证医生存在
        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({ success: false, message: '医生不存在' });
        }

        // 创建问诊记录
        const consultation = new Consultation({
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

        await consultation.save();

        // 增加医生问诊次数
        await Doctor.findByIdAndUpdate(doctorId, {
            $inc: { consultationCount: 1 }
        });

        // 模拟医生自动回复
        setTimeout(async () => {
            const autoReply = {
                sender: 'doctor',
                content: `您好，我是${doctor.name}${doctor.title}。感谢您的信任！请详细描述您的症状，包括：\n1. 主要不适症状\n2. 症状持续时间\n3. 是否有其他伴随症状\n\n我会根据您的情况给出专业建议。`,
                type: 'text'
            };
            await Consultation.findByIdAndUpdate(consultation._id, {
                $push: { messages: autoReply }
            });
        }, 2000);

        res.json({
            success: true,
            data: consultation,
            message: '问诊已创建'
        });
    } catch (error) {
        console.error('创建问诊失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// 获取我的问诊列表
router.get('/consultations/my', auth, async (req, res) => {
    try {
        const consultations = await Consultation.find({ user: req.user._id })
            .populate('doctor', 'name title avatar hospital specialties')
            .sort({ createdAt: -1 })
            .lean();

        res.json({ success: true, data: consultations });
    } catch (error) {
        console.error('获取问诊列表失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// 获取问诊详情
router.get('/consultations/:id', auth, async (req, res) => {
    try {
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
    } catch (error) {
        console.error('获取问诊详情失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// 发送消息
router.post('/consultations/:id/messages', auth, async (req, res) => {
    try {
        const { content, type = 'text' } = req.body;

        const consultation = await Consultation.findOne({
            _id: req.params.id,
            user: req.user._id,
            status: 'active'
        }).populate('doctor');

        if (!consultation) {
            return res.status(404).json({ success: false, message: '问诊记录不存在或已结束' });
        }

        // 添加用户消息
        const userMessage = {
            sender: 'user',
            content,
            type
        };
        consultation.messages.push(userMessage);
        await consultation.save();

        // 模拟医生回复（实际产品中这里应该是真人医生回复）
        setTimeout(async () => {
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
        }, 3000 + Math.random() * 5000);

        res.json({
            success: true,
            message: '消息已发送'
        });
    } catch (error) {
        console.error('发送消息失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// 结束问诊
router.post('/consultations/:id/complete', auth, async (req, res) => {
    try {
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
    } catch (error) {
        console.error('结束问诊失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// ============ 医生入驻申请 ============

// 提交入驻申请
router.post('/apply', async (req, res) => {
    try {
        const {
            name, title, hospital, department,
            specialties, experience, introduction,
            phone, email, licenseNumber, consultationFee
        } = req.body;

        // 验证必填字段
        if (!name || !title || !hospital || !experience || !introduction || !phone || !email || !licenseNumber) {
            return res.status(400).json({
                success: false,
                message: '请填写完整信息'
            });
        }

        // 检查执业证号是否已申请
        const existing = await DoctorApplication.findOne({ licenseNumber });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: '该执业证号已提交过申请'
            });
        }

        // 创建申请
        const application = new DoctorApplication({
            name,
            title,
            hospital,
            department: department || '中医科',
            specialties: specialties || [],
            experience,
            introduction,
            phone,
            email,
            licenseNumber,
            consultationFee: consultationFee || 0
        });

        await application.save();

        res.json({
            success: true,
            message: '申请已提交，请等待审核',
            data: { applicationId: application._id }
        });
    } catch (error) {
        console.error('提交申请失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// 查询申请状态
router.get('/apply/status/:licenseNumber', async (req, res) => {
    try {
        const application = await DoctorApplication.findOne({
            licenseNumber: req.params.licenseNumber
        }).select('status reviewNote createdAt reviewedAt');

        if (!application) {
            return res.status(404).json({
                success: false,
                message: '未找到申请记录'
            });
        }

        res.json({ success: true, data: application });
    } catch (error) {
        console.error('查询申请状态失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// ============ 管理员审核 ============

// 审核申请（管理员）
router.put('/applications/:id', auth, async (req, res) => {
    try {
        // 验证管理员权限
        if (!req.user || req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: '无权限' });
        }

        const { status, reviewNote } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: '无效的审核状态'
            });
        }

        const application = await DoctorApplication.findByIdAndUpdate(
            req.params.id,
            {
                status,
                reviewNote: reviewNote || '',
                reviewedBy: req.user._id,
                reviewedAt: new Date()
            },
            { new: true }
        );

        if (!application) {
            return res.status(404).json({
                success: false,
                message: '申请不存在'
            });
        }

        // 如果通过审核，创建医生账号
        if (status === 'approved') {
            const newDoctor = new Doctor({
                name: application.name,
                title: application.title,
                hospital: application.hospital,
                department: application.department,
                specialties: application.specialties,
                experience: application.experience,
                introduction: application.introduction,
                consultationFee: application.consultationFee,
                avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(application.name)}&background=10b981&color=fff&size=200`,
                status: 'active',
                isOnline: false,
                rating: 5.0,
                consultationCount: 0
            });

            await newDoctor.save();

            return res.json({
                success: true,
                message: '审核通过，医生账号已创建',
                data: { doctorId: newDoctor._id }
            });
        }

        res.json({
            success: true,
            message: status === 'rejected' ? '申请已拒绝' : '审核完成'
        });
    } catch (error) {
        console.error('审核申请失败:', error);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

module.exports = router;

