/**
 * 医生管理控制器 (Doctor Controller)
 * 
 * 职责描述：
 * 管理系统中所有医护人员的数据生命周期。
 * 包含面向用户的医生展示系统，以及面向专业医护人员的入驻申请与管理员审核系统。
 */
const Doctor = require('../models/Doctor');
const DoctorApplication = require('../models/DoctorApplication');
const asyncHandler = require('../utils/asyncHandler');

/**
 * 获取医生列表 (门户检索)
 * 功能：支持按科室/擅长筛选，并提供“评分、咨询量、经验值”等多种排序维度。
 * @route GET /api/doctors
 */
exports.getDoctors = asyncHandler(async (req, res) => {
    const { specialty, sortBy = 'rating' } = req.query;

    // 1. 基础过滤：只展示处于“活跃(active)”状态的医生
    let query = { status: 'active' };
    if (specialty) {
        query.specialties = specialty;
    }

    // 2. 排序权重配置
    const sortOptions = {
        rating: { rating: -1, consultationCount: -1 }, // 优先高评分
        consultations: { consultationCount: -1 },    // 优先高接诊量
        experience: { experience: -1 }                // 优先资深专家
    };

    const doctors = await Doctor.find(query)
        .sort(sortOptions[sortBy] || sortOptions.rating)
        .lean(); // 使用 lean() 提高查询性能（只读场景）

    res.json({ success: true, data: doctors });
});

/**
 * 获取医生详情 (名片主页)
 * @route GET /api/doctors/:id
 */
exports.getDoctorById = asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.params.id).lean();
    if (!doctor) {
        return res.status(404).json({ success: false, message: '医生不存在' });
    }
    res.json({ success: true, data: doctor });
});

/**
 * 提交入驻申请
 * 功能：允许外部中医专家提交资格审查信息。
 * @route POST /api/doctors/apply
 */
exports.applyDoctor = asyncHandler(async (req, res) => {
    const {
        name, title, hospital, department,
        specialties, experience, introduction,
        phone, email, licenseNumber, consultationFee
    } = req.body;

    // 1. 数据完整性检查
    if (!name || !title || !hospital || !experience || !introduction || !phone || !email || !licenseNumber) {
        return res.status(400).json({
            success: false,
            message: '请填写完整信息'
        });
    }

    // 2. 唯一性校验：防止同一张执业证书重复申请
    const existing = await DoctorApplication.findOne({ licenseNumber });
    if (existing) {
        return res.status(400).json({
            success: false,
            message: '该执业证号已提交过申请'
        });
    }

    // 3. 构建申请记录，默认状态为 pending（待审核）
    const application = await DoctorApplication.create({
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

    res.json({
        success: true,
        message: '申请已提交，请等待审核',
        data: { applicationId: application._id }
    });
});

/**
 * 查询申请进展
 * 功能：供申请人凭证号查询当前审核进度。
 * @route GET /api/doctors/apply/status/:licenseNumber
 */
exports.getApplicationStatus = asyncHandler(async (req, res) => {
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
});

/**
 * 获取申请列表（管理员专用）
 * @route GET /api/doctors/applications
 */
exports.getApplications = asyncHandler(async (req, res) => {
    const { status = 'pending' } = req.query;
    // 支持按状态（待审/已过/驳回）进行分榜查询
    const query = status === 'all' ? {} : { status };
    const applications = await DoctorApplication.find(query)
        .sort({ createdAt: -1 })
        .lean();

    res.json({ success: true, data: applications });
});

/**
 * 审核入驻申请（管理员核心流程）
 * 功能：处理申请，若通过则自动同步创建医生主档。
 * @route PUT /api/doctors/applications/:id
 */
exports.reviewApplication = asyncHandler(async (req, res) => {
    const { status, reviewNote } = req.body;

    // 1. 入参校验
    if (!['approved', 'rejected'].includes(status)) {
        return res.status(400).json({
            success: false,
            message: '无效的审核状态'
        });
    }

    // 2. 更新申请状态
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

    // 3. [业务联动]：如果审核通过，则将申请数据“转正”为医生主档数据
    if (status === 'approved') {
        const newDoctor = await Doctor.create({
            name: application.name,
            title: application.title,
            hospital: application.hospital,
            department: application.department,
            specialties: application.specialties,
            experience: application.experience,
            introduction: application.introduction,
            consultationFee: application.consultationFee,
            // 默认随机生成一个头像地址
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(application.name)}&background=10b981&color=fff&size=200`,
            status: 'active',
            isOnline: false,
            rating: 5.0, // 新入驻医生默认满分
            consultationCount: 0
        });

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
});
