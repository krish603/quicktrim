import mongoose from 'mongoose';

const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      console.log('⚠️  No MONGODB_URI provided. Running in development mode without database.');
      console.log('📚 To connect to MongoDB Atlas, see: docs/mongodb-setup.md');
      return;
    }

    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ Database connection error:', error instanceof Error ? error.message : error);
    console.log('⚠️  Continuing without database connection for development...');
    console.log('📚 To fix this, see: docs/mongodb-setup.md');
    // Don't exit in development - allow server to start without DB
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

export default connectDB;
