/**
 * 医生管理控制器 (Doctor Controller)
 * 负责医生列表、详情、入驻申请及管理员审核
 */
const Doctor = require('../models/Doctor');
const DoctorApplication = require('../models/DoctorApplication');
const asyncHandler = require('../utils/asyncHandler');

/**
 * 获取医生列表
 * @route GET /api/doctors
 */
exports.getDoctors = asyncHandler(async (req, res) => {
    const { specialty, sortBy = 'rating' } = req.query;

    let query = { status: 'active' };
    if (specialty) {
        query.specialties = specialty;
    }

    const sortOptions = {
        rating: { rating: -1, consultationCount: -1 },
        consultations: { consultationCount: -1 },
        experience: { experience: -1 }
    };

    const doctors = await Doctor.find(query)
        .sort(sortOptions[sortBy] || sortOptions.rating)
        .lean();

    res.json({ success: true, data: doctors });
});

/**
 * 获取医生详情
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
 * @route POST /api/doctors/apply
 */
exports.applyDoctor = asyncHandler(async (req, res) => {
    const {
        name, title, hospital, department,
        specialties, experience, introduction,
        phone, email, licenseNumber, consultationFee
    } = req.body;

    if (!name || !title || !hospital || !experience || !introduction || !phone || !email || !licenseNumber) {
        return res.status(400).json({
            success: false,
            message: '请填写完整信息'
        });
    }

    const existing = await DoctorApplication.findOne({ licenseNumber });
    if (existing) {
        return res.status(400).json({
            success: false,
            message: '该执业证号已提交过申请'
        });
    }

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
 * 查询申请状态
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
 * 获取申请列表（管理员）
 * @route GET /api/doctors/applications
 */
exports.getApplications = asyncHandler(async (req, res) => {
    const { status = 'pending' } = req.query;
    const query = status === 'all' ? {} : { status };
    const applications = await DoctorApplication.find(query)
        .sort({ createdAt: -1 })
        .lean();

    res.json({ success: true, data: applications });
});

/**
 * 审核申请（管理员）
 * @route PUT /api/doctors/applications/:id
 */
exports.reviewApplication = asyncHandler(async (req, res) => {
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
        const newDoctor = await Doctor.create({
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
