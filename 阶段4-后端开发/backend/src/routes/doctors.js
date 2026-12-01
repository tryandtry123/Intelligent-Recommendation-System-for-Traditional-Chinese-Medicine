/**
 * 医生问诊路由模块 (Doctors & Consultation Routes)
 * 
 * 功能描述：
 * 该模块集成了医生信息展示、入驻申请审核以及医患在线问诊的核心流程。
 */
const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const consultationController = require('../controllers/consultationController');
const { protect, authorize } = require('../middleware/auth');

// ============ 医生公开接口：用于展示医生风采 ============

/**
 * @route   GET /api/doctors
 * @desc    获取所有入驻医生列表（支持筛选）
 * @access  Public
 */
router.get('/', doctorController.getDoctors);


// ============ 入驻申请（公开）：支持外部医师申请加入平台 ============

/**
 * @route   POST /api/doctors/apply
 * @desc    提交执业医生入驻申请（需上传证书等资料）
 * @access  Public
 */
router.post('/apply', doctorController.applyDoctor);

/**
 * @route   GET /api/doctors/apply/status/:licenseNumber
 * @desc    根据执业证号查询申请进度
 * @access  Public
 */
router.get('/apply/status/:licenseNumber', doctorController.getApplicationStatus);


// ============ 管理员审核区（限后台管理） ============

/**
 * @route   GET /api/doctors/applications
 * @desc    获取所有待审核的入驻申请列表
 * @access  Private/Admin (仅限管理员)
 */
router.get('/applications', protect, authorize('admin'), doctorController.getApplications);

/**
 * @route   PUT /api/doctors/applications/:id
 * @desc    对入驻申请执行通过/驳回操作
 * @access  Private/Admin (仅限管理员)
 */
router.put('/applications/:id', protect, authorize('admin'), doctorController.reviewApplication);


// ============ 问诊管理（核心交互环节）：需通过 Token 验证身份 ============

/**
 * @route   POST /api/doctors/consultations
 * @desc    用户向选定医生发起即时问诊
 * @access  Private
 */
router.post('/consultations', protect, consultationController.createConsultation);

/**
 * @route   GET /api/doctors/consultations/my
 * @desc    获取当前用户的历史咨询记录或医生的接诊列表
 * @access  Private
 */
router.get('/consultations/my', protect, consultationController.getMyConsultations);

/**
 * @route   GET /api/doctors/consultations/:id
 * @desc    获取特定一次问诊的完整对话记录
 * @access  Private
 */
router.get('/consultations/:id', protect, consultationController.getConsultationById);

/**
 * @route   POST /api/doctors/consultations/:id/messages
 * @desc    在问诊记录中发送新消息/图片
 * @access  Private
 */
router.post('/consultations/:id/messages', protect, consultationController.sendMessage);

/**
 * @route   POST /api/doctors/consultations/:id/complete
 * @desc    确认问诊已结束，支持后续的服务评价
 * @access  Private
 */
router.post('/consultations/:id/complete', protect, consultationController.completeConsultation);

/**
 * @route   POST /api/doctors/consultations/:id/rate
 * @desc    提交问诊服务评价并更新医师评分
 * @access  Private
 */
router.post('/consultations/:id/rate', protect, consultationController.rateConsultation);

/**
 * @route   GET /api/doctors/:id
 * @desc    获取特定医生的详细资料、专长及排班（放在具名路由之后避免遮蔽）
 * @access  Public
 */
router.get('/:id', doctorController.getDoctorById);

module.exports = router;
