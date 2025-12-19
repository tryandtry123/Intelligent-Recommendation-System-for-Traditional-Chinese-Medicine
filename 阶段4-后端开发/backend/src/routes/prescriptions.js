const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescriptionController');
const { protect, authorize } = require('../middleware/auth');

// GET /api/prescriptions - 获取所有方剂
router.get('/', prescriptionController.getAllPrescriptions);

// GET /api/prescriptions/search/:name - 按名称搜索
router.get('/search/:name', prescriptionController.searchPrescriptionByName);

// GET /api/prescriptions/:id - 获取指定方剂详情
router.get('/:id', prescriptionController.getPrescriptionById);

// 管理员路由
// POST /api/prescriptions - 创建新方剂
router.post('/', protect, authorize('admin'), prescriptionController.createPrescription);

// PUT /api/prescriptions/:id - 更新方剂
router.put('/:id', protect, authorize('admin'), prescriptionController.updatePrescription);

// DELETE /api/prescriptions/:id - 删除方剂
router.delete('/:id', protect, authorize('admin'), prescriptionController.deletePrescription);

module.exports = router;
