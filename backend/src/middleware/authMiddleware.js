// Authentication Middleware
// Authenticated token verify karne ke liye kaam karta hai

const jwt = require('jsonwebtoken');

/**
 * Protect Routes Middlewares
 * Check karta hai ki user token valid hai ya nahi
 * Invalid token ya nahi daalna - API protected paths karne ke liye.
 */
const protect = (req, res, next) => {
  try {
    // Request header se token extract karna
    const token = req.header('Authorization')?.replace('Bearer ', '');

    // Token check karna
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    // JWT token verify karna
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // User information decode kar ke "req.user" set karna
    req.user = decoded.userId;

    // Next middleware function call karna
    next();
  } catch (error) {
    // Invalid token catch karna
    res.status(401).json({ message: 'Token is not valid' });
  }
}

// Protect middleware export karna
module.exports = protect;
