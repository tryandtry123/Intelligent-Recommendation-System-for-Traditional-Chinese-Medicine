// 加载 .env 配置文件，但不覆盖已存在的环境变量（适配 Railway 等部署平台）
require('dotenv').config({ override: false });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const app = express();

// 连接 MongoDB 数据库
connectDB();

// --- 安全增强中间件 ---
// 1. 使用 Helmet 设置安全的 HTTP 响应头
app.use(helmet());

// 2. 限流中间件配置 (防爬虫/暴力破解)
// 适用于全局的通用限流器
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 500, // 限制每个IP每15分钟最多500个请求
    message: { success: false, message: '请求过于频繁，请稍后再试' }
});

// 专门用于认证路由的严格限流器
const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1小时
    max: 50, // 限制每个IP每1小时内最多50次认证请求
    message: { success: false, message: '尝试次数过多，请稍后再试' }
});

// 将通用限流器应用于所有 /api 请求
app.use('/api', apiLimiter);

// --- 结束安全增强中间件 ---

// 中间件配置 - 允许跨域资源共享 (CORS)
const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
    : [
        'http://localhost:5173',
        'http://localhost:3000'
    ];

app.use(cors({
    origin: function (origin, callback) {
        // 允许没有 origin 的请求 (如 mobile apps, curl requests)
        if (!origin) return callback(null, true);

        // 也可以选择在开发环境始终允许跨域
        if (process.env.NODE_ENV !== 'production') {
            return callback(null, true);
        }

        if (allowedOrigins.indexOf(origin) === -1) {
            const msg = 'CORS policy does not allow access from the specified Origin.';
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// 解析 JSON 格式和 URL 编码格式的请求体
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 基础路由：用于验证 API 服务状态
app.get('/', (req, res) => {
    res.json({
        message: '中医药智能推荐系统 API',
        version: '1.0.0',
        status: 'running'
    });
});

// 健康检查接口：用于监控系统运行状况
app.get('/api/health', (req, res) => {
    const mongoose = require('mongoose');
    const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbState = dbStates[mongoose.connection.readyState] || 'unknown';
    const isHealthy = mongoose.connection.readyState === 1;

    res.status(isHealthy ? 200 : 503).json({
        status: isHealthy ? 'OK' : 'DEGRADED',
        timestamp: new Date().toISOString(),
        database: dbState
    });
});

// 注册业务模块路由
app.use('/api/auth', authLimiter, require('./routes/auth')); // 用户认证应用严格限流
app.use('/api/users', require('./routes/users')); // 用户信息
app.use('/api/account', require('./routes/account')); // 账户安全
app.use('/api/favorites', require('./routes/favorites')); // 收藏管理
app.use('/api/recommend', require('./routes/recommendations')); // 智能推荐
app.use('/api/tongue', require('./routes/tongue')); // AI 望舌辨证
app.use('/api/herbs', require('./routes/herbs')); // 中药数据
app.use('/api/prescriptions', require('./routes/prescriptions')); // 方剂数据
app.use('/api/constitution-questionnaire', require('./routes/constitutionQuestionnaire')); // 体质辨识问卷
app.use('/api/recipes', require('./routes/recipes')); // 药膳食疗
app.use('/api/seasonal', require('./routes/seasonalRoutes')); // 四季养生
app.use('/api/knowledge', require('./routes/knowledge')); // 中医科普知识
app.use('/api/community', require('./routes/community')); // 社区问答
app.use('/api/doctors', require('./routes/doctors')); // 中医师问诊
app.use('/api/orders', require('./routes/orders')); // 问诊订单与模拟支付
app.use('/api/upload', require('./routes/upload')); // 文件上传
app.use('/api/agent', require('./routes/agent')); // 智能体对话

// 静态文件服务
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// --- 全局错误处理中间件 ---
// 应始终放在所有路由定义的最后
app.use((err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    console.error(`[Error] - ${req.method} ${req.originalUrl} - ${err.message}`);

    // 开发环境输出堆栈信息，生产环境隐藏
    res.status(statusCode).json({
        success: false,
        message: err.message || '服务器内部错误',
        stack: process.env.NODE_ENV === 'production' ? '🥞' : err.stack
    });
});
// --- 结束全局错误处理 ---

// 配置服务器监听端口
const PORT = process.env.PORT || 5000;

// 启动 Express 服务器
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`服务器已启动，监听端口: ${PORT}`);
        console.log(`当前运行环境: ${process.env.NODE_ENV || 'development'}`);
    });
}

module.exports = app;
