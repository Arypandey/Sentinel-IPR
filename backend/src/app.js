// Express Application Configuration
// Is file mein Express app setup hota hai, routes set hoti hain, aur API endpoints define hote hain

const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const scanRoutes = require('./routes/scans');
const githubAuthRoutes = require('./routes/githubAuth'); // GitHub OAuth routes
const testRoutes = require('./routes/testRoutes'); // Test routes for dry-run
const { serverAdapter } = require('./queue/analysisQueue'); // Bull Board dashboard
const { worker } = require('./worker/analysisWorker'); // Background worker

// Create Express Application
const app = express();

// Port Configuration
const PORT = process.env.PORT || 5000;

// Express Session for OAuth state management (CSRF protection)
// Session ek temporary storage hota hai jo user ke browser se judta hai
// OAuth flow mein state parameter CSRF attacks se protect karta hai
const session = require('express-session');

// Middleware (Requests filter)
app.use(express.json());      // Parse JSON body
app.use(cors());               // Allow cross-origin requests
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded data

// Session middleware setup
// secret: session cookie encrypt karne ke liye
// resave: session ko har baar save na karein (sirf badlav hone par)
// saveUninitialized: nayi session ko save na karein jab tak kuch set na ho
app.use(session({
  secret: process.env.SESSION_SECRET || 'sentinel-ipr-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production', // HTTPS mein sirf production mein
    httpOnly: true, // JavaScript se cookie access na ho sake
    maxAge: 24 * 60 * 60 * 1000 // 24 din ke baad expire ho jayegi
  }
}));

// Health Check Route
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Sentinel IPR Backend API - Running',
    status: 'success'
  });
});

// Health Check Route
app.get('/health', (req, res) => {
  res.status(200).json({
    message: 'Server is healthy',
    status: 'success',
    timestamp: new Date().toISOString()
  });
});

// Test Routes Setup (Dry Run)
app.use('/api/test', testRoutes);

// API Routes Setup
app.use('/api/auth', authRoutes);  // Authentication routes
app.use('/api/users', userRoutes); // User routes
app.use('/api/scans', scanRoutes); // Code scan routes
app.use('/api/github', githubAuthRoutes); // GitHub OAuth routes

// Apply error handler (must be last)
app.use(errorHandler);

// 📊 Bull Board Dashboard — Queue ko UI se dekhne ke liye
// Development mein helpful hai, Production mein alag security settings use karein
app.use('/admin/queues', serverAdapter.getRouter());

// Export Express App
module.exports = app;

// 🔧 Start Background Worker
// Worker tab shuru hota hai jab backend server shuru hota hai
// Process ke background mein chalta rahta hai
console.log('[App] Starting BullMQ worker for code-analysis-queue...');
worker.once('ready', () => {
  console.log('[App] Worker is ready and listening on code-analysis-queue');
});
worker.once('error', (err) => {
  console.error('[App] Worker error:', err);
});
