const express = require('express');
const router = express.Router();
const herbController = require('../controllers/herbController');

// GET /api/herbs - 获取所有中药材
router.get('/', herbController.getAllHerbs);

// GET /api/herbs/search/:name - 按名称搜索
router.get('/search/:name', herbController.searchHerbByName);

// GET /api/herbs/:id - 获取指定中药材详情
router.get('/:id', herbController.getHerbById);

module.exports = router;
