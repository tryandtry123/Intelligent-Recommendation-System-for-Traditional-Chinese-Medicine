require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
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

// Import routes
// const herbRoutes = require('./routes/herbs'); // User deleted this file
// const prescriptionRoutes = require('./routes/prescriptions'); // User deleted this file
const recommendationRoutes = require('./routes/recommendations');
const authRoutes = require('./routes/auth');

// Register routes
// app.use('/api/herbs', herbRoutes); // User deleted this file
// app.use('/api/prescriptions', prescriptionRoutes); // User deleted this file
app.use('/api/recommend', recommendationRoutes);
app.use('/api/auth', authRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
});
