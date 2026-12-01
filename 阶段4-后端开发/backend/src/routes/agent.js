/**
 * 智能体对话路由模块 (AI Agent Routes)
 * 
 * 功能描述：
 * 该模块提供了与中医 AI 智能体（Agent）交互的接口。
 * 采用了开放式设计，允许未登录用户进行基础的中医咨询，提升系统的易用性。
 */

const express = require('express');
const router = express.Router();
const { optionalProtect } = require('../middleware/auth');
const { chat } = require('../controllers/agentController');

/**
 * @route   POST /api/agent/chat
 * @desc    发送消息给中医 AI 向导（支持游客与已登录用户的上下文个性化引导）
 * @access  Public / Optional Auth
 * @param   {string} message - 用户输入的咨询内容
 * @param   {Object} [context] - 前端上下文（currentPath、lastEntity）
 */
router.post('/chat', optionalProtect, chat);

module.exports = router;
