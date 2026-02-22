/**
 * 医生问诊路由 (Doctors Routes)
 * 包含医生列表、问诊管理及入驻申请
 */
const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const consultationController = require('../controllers/consultationController');
const { protect, authorize } = require('../middleware/auth');

// ============ 医生公开接口 ============

/**
 * @route   GET /api/doctors
 * @desc    获取医生列表
 * @access  Public
 */
router.get('/', doctorController.getDoctors);

// ============ 入驻申请（公开） ============

/**
 * @route   POST /api/doctors/apply
 * @desc    提交入驻申请
 * @access  Public
 */
router.post('/apply', doctorController.applyDoctor);

/**
 * @route   GET /api/doctors/apply/status/:licenseNumber
 * @desc    查询申请状态
 * @access  Public
 */
router.get('/apply/status/:licenseNumber', doctorController.getApplicationStatus);

// ============ 管理员审核 ============

/**
 * @route   GET /api/doctors/applications
 * @desc    获取申请列表（管理员）
 * @access  Private/Admin
 */
router.get('/applications', protect, authorize('admin'), doctorController.getApplications);

/**
 * @route   PUT /api/doctors/applications/:id
 * @desc    审核申请（管理员）
 * @access  Private/Admin
 */
router.put('/applications/:id', protect, authorize('admin'), doctorController.reviewApplication);

// ============ 问诊管理（需登录） ============

/**
 * @route   POST /api/doctors/consultations
 * @desc    发起问诊
 * @access  Private
 */
router.post('/consultations', protect, consultationController.createConsultation);

/**
 * @route   GET /api/doctors/consultations/my
 * @desc    获取我的问诊列表
 * @access  Private
 */
router.get('/consultations/my', protect, consultationController.getMyConsultations);

/**
 * @route   GET /api/doctors/consultations/:id
 * @desc    获取问诊详情
 * @access  Private
 */
router.get('/consultations/:id', protect, consultationController.getConsultationById);

/**
 * @route   POST /api/doctors/consultations/:id/messages
 * @desc    发送消息
 * @access  Private
 */
router.post('/consultations/:id/messages', protect, consultationController.sendMessage);

/**
 * @route   POST /api/doctors/consultations/:id/complete
 * @desc    结束问诊
 * @access  Private
 */
router.post('/consultations/:id/complete', protect, consultationController.completeConsultation);

// ============ 医生详情（放最后，避免 /:id 匹配到其他路由） ============

/**
 * @route   GET /api/doctors/:id
 * @desc    获取医生详情
 * @access  Public
 */
router.get('/:id', doctorController.getDoctorById);

module.exports = router;
