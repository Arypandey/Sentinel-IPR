// Error Handler Middleware
// Handle errors globally karta hai aur proper response bhejta hai

/**
 * Global Error Handling Middleware
 * Errors catch kar ke clean response format mein bhejta hai
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const errorHandler = (err, req, res, next) => {
  // Error logs print karna (for debugging)
  console.error('❌ Error:', err.stack || err.message);

  // Error status code - default errors ko 500 Internal Server Error
  const statusCode = err.statusCode || 500;

  // Error message - development aur production environment alag handling
  const message = err.message || 'Internal Server Error';

  // Development mode mein full error details bhejenge
  const errorDetails = process.env.NODE_ENV === 'development' ? {
    error: err,
    stack: err.stack,
    message: err.message
  } : {};

  // Clean error response bhejenge
  res.status(statusCode).json({
    success: false,
    message: message,
    error: errorDetails
  });
};

// Error handler export karna
module.exports = errorHandler;
