import mongoose from 'mongoose';
import config from './config.js';

const { mongoUri } = config;

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(mongoUri, {
      // Connection options for Atlas
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
    });

    console.log(`MongoDB connected successfully: ${conn.connection.host}`);

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed through app termination');
      process.exit(0);
    });

    // Handle connection errors after initial connection
    mongoose.connection.on('error', (err) => {
      console.error(`MongoDB connection error: ${err}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
    });

  } catch (error) {
    console.error(`Database connection error: ${error.message}`);
    console.error('Full error:', error);
    process.exit(1);
  }
};

export { mongoose };
export default connectDB;
