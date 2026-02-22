const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.error('[DB] MONGODB_URI 环境变量未设置');
    return;
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`[DB] MongoDB 已连接: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[DB] MongoDB 连接失败: ${error.message}`);
    // 5秒后自动重连
    setTimeout(() => connectDB(), 5000);
  }
};

module.exports = connectDB;
