// Database Configuration
// Is file se MongoDB database se connection establish hoti hai

const mongoose = require('mongoose');

/**
 * Connect to MongoDB database
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  try {
    // MongoDB URI ko environment variables se read karna
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      // Ye dry-run mode hai ya environment not set
      console.log('⚠️  MongoDB URI not configured');
      console.log('ℹ️  Server will start in read-only mode (no write operations)');
      return;
    }

    // MongoDB connection attempt karna
    await mongoose.connect(mongoURI);

    // Connection success message log karna
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    // Connection error catch karna
    console.error('❌ Database connection error:', error.message);
    console.log('⚠️  Server will start in offline mode');
    console.log('ℹ️  Some features may not work without database');
  }
};

// Database connection export karna for reuse
module.exports = connectDB;
