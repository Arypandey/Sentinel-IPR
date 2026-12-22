// Load environment variables FIRST before any other imports
require('dotenv').config();

// Sentinel IPR Backend Server Entry Point
// Is file se server start hoti hai aur saari files set up hoti hain

const app = require('./src/app');
const connectDB = require('./src/config/database');

const startServer = async () => {
  try {
    // Database se connect karna
    await connectDB();

    // Server ko port pe start karna
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`🚀 Sentinel IPR Backend server running on port ${PORT}`);
      console.log(`✅ Environment: ${process.env.NODE_ENV || 'unknown'}`);
    });
  } catch (error) {
    console.error('❌ Server startup error:', error.message);
    process.exit(1); // Server fail hone par exit karna
  }
};

// Server start karna
startServer();
