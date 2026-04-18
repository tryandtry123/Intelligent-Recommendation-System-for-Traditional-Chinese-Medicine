/**
 * 方剂数据路由模块 (Prescriptions Data Routes)
 * 
 * 功能描述：
 * 负责中医药方剂库的检索与管理。方剂是中医临床的核心，包含组成、功效、主治及用法等。
 * 支持普通用户的查询与搜索，同时集成了管理员权限对数据进行增删改查。
 */
const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescriptionController');
const { protect, authorize } = require('../middleware/auth');

// ============ 普通用户接口：公开检索 ============

/**
 * @route   GET /api/prescriptions
 * @desc    获取所有方剂的精简列表（支持分类筛选和分页）
 */
router.get('/', prescriptionController.getAllPrescriptions);

/**
 * @route   GET /api/prescriptions/search/:name
 * @desc    按方剂名进行精准或模糊搜索
 */
router.get('/search/:name', prescriptionController.searchPrescriptionByName);

/**
 * @route   GET /api/prescriptions/:id
 * @desc    获取指定方剂的完整详情（方组、加减、禁忌等）
 */
router.get('/:id', prescriptionController.getPrescriptionById);


// ============ 管理员接口：数据维护 (需 Admin 权限) ============

/**
 * @route   POST /api/prescriptions
 * @desc    收录新的中医方剂
 * @access  Private/Admin
 */
router.post('/', protect, authorize('admin'), prescriptionController.createPrescription);

/**
 * @route   PUT /api/prescriptions/:id
 * @desc    更新已有方剂的具体内容
 * @access  Private/Admin
 */
router.put('/:id', protect, authorize('admin'), prescriptionController.updatePrescription);

/**
 * @route   DELETE /api/prescriptions/:id
 * @desc    从数据库中移除方剂记录
 * @access  Private/Admin
 */
router.delete('/:id', protect, authorize('admin'), prescriptionController.deletePrescription);

module.exports = router;
