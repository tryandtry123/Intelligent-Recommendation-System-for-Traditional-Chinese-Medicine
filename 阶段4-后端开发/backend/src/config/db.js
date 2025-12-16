const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  console.log('MONGODB_URI exists:', !!mongoUri);
  console.log('MONGODB_URI starts with:', mongoUri ? mongoUri.substring(0, 30) + '...' : 'undefined');

  if (!mongoUri) {
    console.error('MONGODB_URI environment variable is not set!');
    console.log('Available env vars:', Object.keys(process.env).filter(k => k.includes('MONGO') || k.includes('NODE')));
    return; // Don't exit, let the server run for debugging
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    // Don't exit immediately, allow retries
    setTimeout(() => connectDB(), 5000);
  }
};

module.exports = connectDB;
