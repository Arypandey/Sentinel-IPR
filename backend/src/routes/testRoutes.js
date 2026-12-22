// Test Routes - For Dry Run Testing (No Database Required)
// Koi testing ke liye simple placeholder endpoints

const express = require('express');
const router = express.Router();

/**
 * GET /api/test/status
 * Server status check (without DB dependency)
 */
router.get('/status', (req, res) => {
  res.status(200).json({
    message: 'Sentinel IPR Backend is running (Dry Run Mode)',
    status: 'success',
    environment: process.env.NODE_ENV || 'development',
    port: process.env.PORT || 5000,
    database: 'dry-run (connection mocked)',
    timestamp: new Date().toISOString()
  });
});

/**
 * POST /api/test/hello
 * Simple echo test
 */
router.post('/hello', (req, res) => {
  const data = req.body;
  res.status(200).json({
    message: 'Hello! Received your request',
    received: data,
    timestamp: new Date().toISOString()
  });
});

/**
 * GET /api/test/health
 * Health endpoint (alternative to root /health)
 */
router.get('/health', (req, res) => {
  res.status(200).json({
    message: 'Dry-run server is healthy',
    status: 'success'
  });
});

module.exports = router;
