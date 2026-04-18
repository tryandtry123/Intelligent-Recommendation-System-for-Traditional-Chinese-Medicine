/**
 * 智能体对话路由模块 (AI Agent Routes)
 * 
 * 功能描述：
 * 该模块提供了与中医 AI 智能体（Agent）交互的接口。
 * 采用了开放式设计，允许未登录用户进行基础的中医咨询，提升系统的易用性。
 */

const express = require('express');
const router = express.Router();
const { chat } = require('../controllers/agentController');

/**
 * @route   POST /api/agent/chat
 * @desc    发送消息给中医 AI 助手并获取回答
 * @access  Public (公开)
 * @param   {string} message - 用户输入的咨询内容
 */
router.post('/chat', chat);

module.exports = router;
