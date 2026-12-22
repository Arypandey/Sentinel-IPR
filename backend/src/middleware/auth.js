const jwt = require('jsonwebtoken');
const { User } = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

function mem() {
  return global.__sentinelMemory;
}

/**
 * Authenticate a request using a Bearer JWT.
 * Works with both Mongoose and the in-memory fallback store.
 */
async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  let user;
  if (mongooseConnected()) {
    user = await User.findById(decoded.userId).select('-password');
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user.toJSON ? user.toJSON() : user;
  } else {
    user = mem().users.find((u) => u.id === String(decoded.userId));
    if (!user) return res.status(401).json({ error: 'User not found' });
    const { password, ...rest } = user;
    req.user = rest;
  }

  next();
}

function mongooseConnected() {
  const mongoose = require('mongoose');
  return mongoose.connection.readyState === 1;
}

module.exports = { authMiddleware, JWT_SECRET };
