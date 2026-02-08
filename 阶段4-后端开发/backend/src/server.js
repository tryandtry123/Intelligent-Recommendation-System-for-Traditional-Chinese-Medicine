// 加载 .env 配置文件，但不覆盖已存在的环境变量（适配 Railway 等部署平台）
require('dotenv').config({ override: false });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();

// 连接 MongoDB 数据库
connectDB();

// 中间件配置 - 允许跨域资源共享 (CORS)
app.use(cors({
    origin: '*',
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
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        database: 'Connected'
    });
});

// 注册业务模块路由
app.use('/api/auth', require('./routes/auth')); // 用户认证
app.use('/api/recommend', require('./routes/recommendations')); // 智能推荐
app.use('/api/herbs', require('./routes/herbs')); // 中药数据
app.use('/api/prescriptions', require('./routes/prescriptions')); // 方剂数据
app.use('/api/constitution-questionnaire', require('./routes/constitutionQuestionnaire')); // 体质辨识问卷
app.use('/api/recipes', require('./routes/recipes')); // 药膳食疗
app.use('/api/seasonal', require('./routes/seasonalRoutes')); // 四季养生
app.use('/api/knowledge', require('./routes/knowledge')); // 中医科普知识
app.use('/api/community', require('./routes/community')); // 社区问答
app.use('/api/doctors', require('./routes/doctors')); // 中医师问诊
app.use('/api/upload', require('./routes/upload')); // 文件上传

// 静态文件服务
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// 配置服务器监听端口
const PORT = process.env.PORT || 5000;

// 启动 Express 服务器
app.listen(PORT, () => {
    console.log(`服务器已启动，监听端口: ${PORT}`);
    console.log(`当前运行环境: ${process.env.NODE_ENV || 'development'}`);
});
