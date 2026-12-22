const mongoose = require('mongoose');

/**
 * Connect to MongoDB.
 *
 * Falls back to an in-memory store when MongoDB is unavailable so the
 * API still starts and works in environments without a running MongoDB.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/sentinel-ipr';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000,
    });
    console.log(`[db] Connected to MongoDB: ${uri}`);
    return;
  } catch (err) {
    console.warn(`[db] MongoDB unavailable (${err.message}). Running in in-memory fallback mode.`);
    // Fallback: an in-memory store so the API remains usable without MongoDB.
    global.__sentinelMemory = global.__sentinelMemory || {
      users: [],
      scans: [],
      reviews: [],
      nextUserId: 1,
      nextScanId: 1,
      nextReviewId: 1,
    };
  }
}

module.exports = { connectDB };
