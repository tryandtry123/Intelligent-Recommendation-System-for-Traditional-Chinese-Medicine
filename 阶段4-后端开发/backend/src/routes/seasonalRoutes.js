const express = require('express');
const router = express.Router();
const seasonalController = require('../controllers/seasonalController');

router.get('/current', seasonalController.getCurrentSeasonalAdvice);

module.exports = router;
