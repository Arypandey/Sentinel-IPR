const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models/User');
const { JWT_SECRET } = require('../middleware/auth');

function mem() {
  return global.__sentinelMemory;
}

const SALT_ROUNDS = 10;

/**
 * POST /api/auth/register
 */
async function register(req, res) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    let user;
    if (mongooseConnected()) {
      const existing = await User.findOne({ $or: [{ email }, { username }] });
      if (existing) {
        return res.status(409).json({ error: 'Username or email already exists' });
      }
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      user = await User.create({ username, email, password: passwordHash });
      return res.status(201).json({
        message: 'User registered successfully',
        user: user.toJSON ? user.toJSON() : user,
      });
    }

    if (mem().users.find((u) => u.email === email || u.username === username)) {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    user = {
      id: String(mem().nextUserId++),
      username,
      email,
      password: passwordHash,
      createdAt: new Date(),
    };
    mem().users.push(user);
    const { password: _pw, ...publicUser } = user;
    return res.status(201).json({ message: 'User registered successfully', user: publicUser });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ error: 'Registration failed' });
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    let user;
    if (mongooseConnected()) {
      user = await User.findOne({ email });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
    } else {
      user = mem().users.find((u) => u.email === email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
    }

    const token = jwt.sign({ userId: String(user._id || user.id) }, JWT_SECRET, {
      expiresIn: '7d',
    });

    return res.json({
      message: 'Login successful',
      token,
      user: user.toJSON ? user.toJSON() : user,
    });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
}

/**
 * POST /api/auth/change-password
 * Body: { email, currentPassword, newPassword }
 */
async function changePassword(req, res) {
  try {
    const { email, currentPassword, newPassword } = req.body;

    if (!email || !currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Email, current password, and new password are required',
      });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const userId = req.user._id || req.user.id;
    let user;

    if (mongooseConnected()) {
      user = await User.findById(userId);
    } else {
      user = mem().users.find((candidate) => candidate.id === String(userId));
    }

    if (!user || user.email.toLowerCase().trim() !== normalizedEmail) {
      return res.status(401).json({ error: 'Invalid email or current password' });
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or current password' });
    }

    user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
    if (mongooseConnected()) await user.save();

    return res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('changePassword error:', err);
    return res.status(500).json({ error: 'Password change failed' });
  }
}

function mongooseConnected() {
  const mongoose = require('mongoose');
  return mongoose.connection.readyState === 1;
}

/**
 * GET /api/auth/me — get current logged-in user
 */
async function getMe(req, res) {
  try {
    const userId = req.user._id || req.user.id;
    let user;
    if (mongooseConnected()) {
      user = await User.findById(userId).select('-password');
      if (!user) return res.status(404).json({ error: 'User not found' });
      return res.json({ user: user.toJSON ? user.toJSON() : user });
    }
    user = mem().users.find((u) => u.id === String(userId));
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { password, ...publicUser } = user;
    return res.json({ user: publicUser });
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ error: 'Failed to get user' });
  }
}

module.exports = { register, login, getMe, changePassword };
