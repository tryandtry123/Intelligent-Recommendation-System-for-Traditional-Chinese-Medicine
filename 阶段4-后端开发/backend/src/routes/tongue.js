/**
 * AI 望舌辨证路由模块 (Tongue Diagnosis Routes)
 *
 * 挂载路径：/api/tongue
 */
const express = require('express');
const router = express.Router();
const tongueController = require('../controllers/tongueController');

router.get('/presets', tongueController.getPresets);
router.post('/analyze', tongueController.analyzeTongue);

module.exports = router;
