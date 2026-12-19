const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || /^your_|placeholder/i.test(uri.trim())) {
    throw new Error(
      'MONGODB_URI is missing or still set to a placeholder. Configure a valid connection string in server/.env.'
    );
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
