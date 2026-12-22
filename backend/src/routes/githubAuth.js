const express = require('express');
const router = express.Router();
const crypto = require('crypto');

// GitHub OAuth configuration
const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || 'your_github_client_id';
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || 'your_github_client_secret';

// Generate state parameter for OAuth flow (CSRF protection)
function generateState() {
  return crypto.randomBytes(16).toString('hex');
}

// GitHub OAuth authorize URL
router.post('/authorize', (req, res) => {
  const state = generateState();
  req.session.oauthState = state;

  const githubAuthUrl = 'https://github.com/login/oauth/authorize' +
    '?client_id=' + GITHUB_CLIENT_ID +
    '&redirect_uri=' + encodeURIComponent('http://localhost:5000/api/github/callback') +
    '&scope=user:email,repo' +
    '&state=' + state;

  res.json({ authorizeUrl: githubAuthUrl });
});

// GitHub OAuth callback
router.get('/github/callback', async (req, res) => {
  const { code, state } = req.query;
  const storedState = req.session?.oauthState;

  if (!storedState || storedState !== state) {
    return res.status(400).json({ error: 'Invalid state parameter' });
  }

  // Exchange code for access token using node-fetch
  const nodeFetch = require('node-fetch');
  const tokenUrl = 'https://github.com/login/oauth/access_token';
  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    client_secret: GITHUB_CLIENT_SECRET,
    code: code,
    redirect_uri: 'http://localhost:5000/api/github/callback'
  });

  try {
    const tokenResponse = await nodeFetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error) {
      return res.status(400).json({ error: 'Failed to exchange code for token', details: tokenData });
    }

    // Store GitHub token in session
    req.session.githubToken = tokenData.access_token;

    // Optionally fetch user info from GitHub API
    const githubUserResponse = await nodeFetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`,
        'User-Agent': 'Sentinel-IPR'
      }
    });
    const githubUser = await githubUserResponse.json();

    // Redirect back to frontend dashboard with success flag
    const frontendUrl = 'http://localhost:5173/dashboard?github=connected';
    res.redirect(frontendUrl);
  } catch (err) {
    console.error('GitHub OAuth token exchange error:', err);
    const frontendUrl = 'http://localhost:5173/dashboard?github=error';
    res.redirect(frontendUrl);
  }
});

// Check if user is connected to GitHub
router.get('/connected', (req, res) => {
  const githubToken = req.session?.githubToken;
  if (githubToken) {
    res.json({ connected: true });
  } else {
    res.json({ connected: false });
  }
});

// Disconnect GitHub account
router.get('/disconnect', (req, res) => {
  req.session.destroy();
  res.json({ message: 'GitHub connection removed' });
});

module.exports = router;