const { Scan } = require('../models/Scan');
const { Review } = require('../models/Review');
const { addAnalysisJob } = require('../queue/analysisQueue');

function mongooseConnected() {
  const mongoose = require('mongoose');
  return mongoose.connection.readyState === 1;
}

function mem() {
  return global.__sentinelMemory;
}

/**
 * Simple heuristic code analyzer used when the Python/AI service is unavailable.
 * Returns a list of issues, a quality score, and a short explanation.
 */
function isLikelyCode(code, language = 'javascript') {
  if (!code || !code.trim()) return false;
  const trimmed = code.trim();
  // Code-like patterns: keywords, brackets, arrows, operators, comments, HTML tags
  const patterns = [
    /\b(const|let|var|function|class|if|else|for|while|return|import|export|def|print|console\.log|document|window|public|private|void|int|string|bool|include|using|namespace|package|func|var|println|puts|echo)\b/,
    /[{}(;[\])]/,
    /=>/,
    /==|!=/,
    /\/\/|\/\*|\*\/|# /,
    /<[a-z][\s>]/,
  ];
  return patterns.some((p) => p.test(trimmed));
}

/**
 * Simple heuristic code analyzer used when the Python/AI service is unavailable.
 * Returns a list of issues, a quality score, and a short explanation.
 */
function analyzeCode(code, language = 'javascript') {
  const issues = [];
  const lines = code.split('\n');

  // Non-code input (plain text) — don't run code analysis on it
  if (!isLikelyCode(code, language)) {
    return {
      issues: [],
      qualityScore: 100,
      summary:
        'This does not appear to be code. Please paste actual code (JavaScript, Python, etc.) to scan.',
    };
  }

  lines.forEach((line, i) => {
    const num = i + 1;
    const trimmed = line.trim();

    // Security: potential SQL injection via string concatenation
    if (/(\.query|\.execute|\.raw)\s*\(.*['"`]\s*\+/.test(line)) {
      issues.push({
        type: 'security',
        severity: 'critical',
        title: 'Possible SQL injection',
        description: 'User input appears to be concatenated directly into a query string.',
        line: num,
        suggestion: 'Use parameterized queries / prepared statements instead of string concatenation.',
      });
    }

    // Security: eval usage
    if (/\beval\s*\(/.test(line)) {
      issues.push({
        type: 'security',
        severity: 'high',
        title: 'Use of eval()',
        description: 'eval() can execute arbitrary code and is a security risk.',
        line: num,
        suggestion: 'Avoid eval(); use JSON.parse() or a safer alternative.',
      });
    }

    // Bug: console.log left in production code
    if (/\bconsole\.(log|debug|info)\s*\(/.test(line)) {
      issues.push({
        type: 'quality',
        severity: 'low',
        title: 'console statement in code',
        description: 'Remove debugging console statements before production.',
        line: num,
        suggestion: 'Remove the console statement or replace with a logger.',
      });
    }

    // Performance: for..of with await (sequential)
    if (/for\s*\(.*\bof\b.*\)/.test(line) && /\bawait\b/.test(line)) {
      issues.push({
        type: 'performance',
        severity: 'medium',
        title: 'Sequential awaits in a loop',
        description: 'Awaiting inside a loop runs operations sequentially.',
        line: num,
        suggestion: 'Consider Promise.all() if the iterations are independent.',
      });
    }

    // Bug: var usage
    if (/\bvar\s+\w/.test(line)) {
      issues.push({
        type: 'quality',
        severity: 'low',
        title: 'Use of var',
        description: 'var is function-scoped and can cause surprising behavior.',
        line: num,
        suggestion: 'Prefer const or let instead of var.',
      });
    }

    // Security: hardcoded secret-like strings
    if (/((api|secret|private)?_?key|password|token)\s*[:=]\s*['"][^'"]{4,}['"]/i.test(line)) {
      issues.push({
        type: 'security',
        severity: 'high',
        title: 'Possible hardcoded secret',
        description: 'A secret or API key may be hardcoded in the source.',
        line: num,
        suggestion: 'Move secrets to environment variables.',
      });
    }
  });

  // Severity weights
  const weights = { critical: 25, high: 15, medium: 8, low: 3 };
  let penalty = 0;
  issues.forEach((issue) => {
    penalty += weights[issue.severity] || 5;
  });

  const qualityScore = Math.max(0, Math.round(100 - penalty));

  const summary = issues.length
    ? `Found ${issues.length} issue(s) in the scanned code.`
    : 'No issues detected. Code looks clean!';

  return { issues, qualityScore, summary };
}

/**
 * POST /api/scans
 */
async function createScan(req, res) {
  try {
    const { title, language, code } = req.body;
    const userId = req.user._id || req.user.id;

    if (!code) {
      return res.status(400).json({ error: 'Code is required' });
    }

    // Create the scan record before starting analysis.
    const scanData = {
      user: userId,
      title: title && title.trim() ? title.trim() : 'Untitled Scan',
      language: language || 'javascript',
      code,
      status: 'pending', // Analysis chal rahi hai background mein
    };

    let scan;

    if (mongooseConnected()) {
      scan = await Scan.create(scanData);
    } else {
      scan = {
        id: String(mem().nextScanId++),
        user: userId,
        title: title && title.trim() ? title.trim() : 'Untitled Scan',
        language: language || 'javascript',
        code,
        status: 'pending',
        createdAt: new Date(),
      };
      mem().scans.push(scan);
    }

    const scanId = String(scan._id || scan.id);

    if (!mongooseConnected()) {
      const analysis = analyzeCode(code, scanData.language);
      scan.status = 'completed';
      scan.qualityScore = analysis.qualityScore;

      const review = {
        id: String(mem().nextReviewId++),
        scan: scanId,
        user: userId,
        ...analysis,
        aiExplanation: '',
        aiFixSuggestions: [],
        createdAt: new Date(),
      };
      mem().reviews.push(review);

      return res.status(201).json({
        message: 'Scan created and analyzed',
        scan: {
          id: scanId,
          title: scan.title,
          language: scan.language,
          status: scan.status,
          qualityScore: scan.qualityScore,
        },
        review,
      });
    }

    // Queue background analysis job — the scan detail page polls its status.
    try {
      const job = await addAnalysisJob({
        scanId,
        userId: userId,
        code: code,
        language: scanData.language,
      });

      // Return job ID so frontend can poll for analysis status
      return res.status(201).json({
        message: 'Scan created and analysis started in background',
        scan: {
          id: scanId,
          title: scan.title,
          language: scan.language,
          status: scan.status,
        },
        jobId: job.id,
        queue: job.queueName,
        status: job.state,
      });
    } catch (queueErr) {
      console.error('Failed to queue analysis job:', queueErr);
      await Scan.findByIdAndUpdate(scanId, { status: 'failed' });
      return res.status(503).json({
        error: 'Scan was created, but analysis could not be queued',
        scan: {
          id: scanId,
          title: scan.title,
          language: scan.language,
          status: 'failed',
        },
      });
    }
  } catch (err) {
    console.error('createScan error:', err);
    return res.status(500).json({ error: 'Scan creation failed' });
  }
}

/**
 * GET /api/scans  — list scans for the authenticated user
 */
async function listScans(req, res) {
  try {
    const userId = req.user._id || req.user.id;

    let scans;
    if (mongooseConnected()) {
      scans = await Scan.find({ user: userId }).sort({ createdAt: -1 }).lean();
    } else {
      scans = mem().scans
        .filter((s) => s.user === userId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.json({ scans });
  } catch (err) {
    console.error('listScans error:', err);
    return res.status(500).json({ error: 'Failed to load scans' });
  }
}

/**
 * GET /api/scans/:id  — get a single scan with its review
 */
async function getScan(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    let scan, review;
    if (mongooseConnected()) {
      scan = await Scan.findOne({ _id: id, user: userId }).lean();
      if (!scan) return res.status(404).json({ error: 'Scan not found' });
      review = await Review.findOne({ scan: id }).lean();
    } else {
      scan = mem().scans.find((s) => s.id === id && s.user === userId);
      if (!scan) return res.status(404).json({ error: 'Scan not found' });
      review = mem().reviews.find((r) => r.scan === id);
    }

    return res.json({ scan, review });
  } catch (err) {
    console.error('getScan error:', err);
    return res.status(500).json({ error: 'Failed to load scan' });
  }
}

/**
 * DELETE /api/scans/:id  — delete a scan
 */
async function deleteScan(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    let deleted = false;
    if (mongooseConnected()) {
      const scan = await Scan.findOneAndDelete({ _id: id, user: userId });
      if (!scan) return res.status(404).json({ error: 'Scan not found' });
      await Review.deleteOne({ scan: id });
      deleted = true;
    } else {
      const scanIndex = mem().scans.findIndex((s) => s.id === id && s.user === userId);
      if (scanIndex === -1) return res.status(404).json({ error: 'Scan not found' });
      mem().scans.splice(scanIndex, 1);
      mem().reviews = mem().reviews.filter((r) => r.scan !== id);
      deleted = true;
    }

    if (deleted) {
      return res.json({ message: 'Scan deleted successfully' });
    }
    return res.status(404).json({ error: 'Scan not found' });
  } catch (err) {
    console.error('deleteScan error:', err);
    return res.status(500).json({ error: 'Scan deletion failed' });
  }
}

/**
 * Call Python AI service for AI-powered code analysis.
 * Falls back to static heuristic analysis if the service is unavailable.
 */
async function callPythonService(code, language) {
  const pythonServiceUrl = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';
  try {
    const nodeFetch = (await import('node-fetch')).default;
    const response = await nodeFetch(`${pythonServiceUrl}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language }),
    });
    if (!response.ok) throw new Error(`Python service responded ${response.status}`);
    const data = await response.json();
    return {
      issues: data.issues || [],
      qualityScore: data.qualityScore ?? 100,
      summary: data.summary || 'AI analysis complete.',
      aiExplanation: data.aiExplanation || '',
      aiFixSuggestions: data.aiFixSuggestions || [],
    };
  } catch (err) {
    console.error('Python service unavailable, falling back to static analysis:', err.message);
    return null;
  }
}

module.exports = { createScan, listScans, getScan, deleteScan, analyzeCode, callPythonService };
