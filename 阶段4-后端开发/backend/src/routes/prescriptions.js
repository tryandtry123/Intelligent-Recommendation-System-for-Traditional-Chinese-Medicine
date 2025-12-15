const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescriptionController');

// GET /api/prescriptions - 获取所有方剂
router.get('/', prescriptionController.getAllPrescriptions);

// GET /api/prescriptions/search/:name - 按名称搜索
router.get('/search/:name', prescriptionController.searchPrescriptionByName);

// GET /api/prescriptions/:id - 获取指定方剂详情
router.get('/:id', prescriptionController.getPrescriptionById);

module.exports = router;
