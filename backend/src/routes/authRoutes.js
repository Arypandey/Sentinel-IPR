// Authentication Routes
// Auth routes define karta hai login/register ke liye

const express = require('express');
const router = express.Router();

// Import Auth Controller
const { register, login, getMe, changePassword } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

// Public Routes (No authentication required)

// Register new user
router.post('/register', register);

// Login user
router.post('/login', login);

// Protected Routes (Authentication required)

// Get current user info
router.get('/me', authMiddleware, getMe);
router.post('/change-password', authMiddleware, changePassword);

// Future routes (commented - will implement later)
// router.post('/logout', protect, logout);
// router.post('/refresh', refreshToken);
// router.post('/reset-password/:token', resetPassword);

module.exports = router;
