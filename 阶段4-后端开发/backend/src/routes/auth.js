/**
 * 用户认证路由模块 (User Authentication Routes)
 * 
 * 功能描述：
 * 该模块是系统进入的关口，负责用户账号的创建、凭证校验以及第三方（微信）登录流程。
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

/**
 * @route   POST /api/auth/register
 * @desc    注册新用户账号并返回 JWT Token
 * @access  Public (公开)
 */
router.post('/register', authController.register);

/**
 * @route   POST /api/auth/login
 * @desc    用户登录校验，返回访问令牌及基础用户信息
 * @access  Public (公开)
 */
router.post('/login', authController.login);

/**
 * @route   POST /api/auth/wechat
 * @desc    微信公众号静默登录/网页授权登录
 * @access  Public (公开)
 * @note    用于支持在移动端微信环境内的快速无感登录
 */
router.post('/wechat', authController.wechatLogin);

module.exports = router;
