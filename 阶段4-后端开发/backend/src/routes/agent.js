/**
 * 智能体路由 (Agent Routes)
 * POST /api/agent/chat — 智能体对话接口
 */

const express = require('express');
const router = express.Router();
const { chat } = require('../controllers/agentController');

// 智能体对话 — 无需登录即可使用
router.post('/chat', chat);

module.exports = router;
