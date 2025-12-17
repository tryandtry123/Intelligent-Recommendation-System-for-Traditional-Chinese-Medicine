// Load .env file, but don't override existing environment variables (Railway sets them)
require('dotenv').config({ override: false });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware - Enable CORS for all origins
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Basic route for testing
app.get('/', (req, res) => {
    res.json({
        message: '中医药智能推荐系统 API',
        version: '1.0.0',
        status: 'running'
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        database: 'Connected'
    });
});

// 注册路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/recommend', require('./routes/recommendations'));
app.use('/api/herbs', require('./routes/herbs'));
app.use('/api/prescriptions', require('./routes/prescriptions'));
app.use('/api/constitution-questionnaire', require('./routes/constitutionQuestionnaire'));



const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
});
