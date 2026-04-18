/**
 * 数据库配置与连接模块
 * 使用 Mongoose 连接 MongoDB 数据库
 */
const mongoose = require('mongoose');

/**
 * 异步连接 MongoDB 数据库
 * 从环境变量中读取 MONGODB_URI 并建立连接
 * 如果连接失败，将会在 5 秒后尝试自动重连
 * 
 * @async
 * @function connectDB
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  // 从环境变量中获取 MongoDB 连接字符串
  const mongoUri = process.env.MONGODB_URI;

  // 检查环境变量是否存在
  if (!mongoUri) {
    console.error('[DB] MONGODB_URI 环境变量未设置');
    return;
  }

  try {
    // 尝试建立数据库连接
    const conn = await mongoose.connect(mongoUri);
    console.log(`[DB] MongoDB 已连接: ${conn.connection.host}`);
  } catch (error) {
    // 捕获并打印连接错误
    console.error(`[DB] MongoDB 连接失败: ${error.message}`);
    // 5秒后自动重连机制，确保服务的韧性
    setTimeout(() => connectDB(), 5000);
  }
};

module.exports = connectDB;
