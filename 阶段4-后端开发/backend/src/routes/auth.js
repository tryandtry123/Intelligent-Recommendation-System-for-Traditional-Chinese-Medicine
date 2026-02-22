/**
 * 认证路由 (Auth Routes)
 * 仅包含注册、登录和微信登录
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

/**
 * @route   POST /api/auth/register
 * @desc    注册新用户
 * @access  Public
 */
router.post('/register', authController.register);

/**
 * @route   POST /api/auth/login
 * @desc    用户登录
 * @access  Public
 */
router.post('/login', authController.login);

/**
 * @route   POST /api/auth/wechat
 * @desc    微信公众号网页授权登录
 * @access  Public
 */
router.post('/wechat', authController.wechatLogin);

module.exports = router;
