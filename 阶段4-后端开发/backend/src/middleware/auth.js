const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * 保护路由中间件
 * 验证请求头中的 Bearer Token
 */
exports.protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            // 获取Token (Bearer <token>)
            token = req.headers.authorization.split(' ')[1];

            // 验证Token
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_key_fallback_do_not_use_in_production');

            // 获取用户并挂载到req对象
            req.user = await User.findById(decoded.id);

            next();
        } catch (error) {
            console.error('Token验证失败:', error);
            return res.status(401).json({
                success: false,
                message: '未授权，Token无效'
            });
        }
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: '未授权，无Token'
        });
    }
};
/**
 * 可选保护路由中间件
 * 如果有Token则验证并挂载用户，没有则直接放行
 */
exports.optionalProtect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_key_fallback_do_not_use_in_production');
            req.user = await User.findById(decoded.id);
        } catch (error) {
            console.error('可选Token验证失败:', error);
            // 验证失败不报错，直接进入下一步
        }
    }
    next();
};

/**
 * 角色授权中间件
 * 限制只有特定角色的用户可以访问
 */
exports.authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `用户角色 ${req.user ? req.user.role : 'unknown'} 无权访问此路由`
            });
        }
        next();
    };
};
