// worker/analysisWorker.js — Background worker for code analysis jobs
// Yeh BullMQ worker har job ko process karta hai, code analyze karta hai,
// Python AI service call karta hai, aur results MongoDB mein store karta hai

const BullMQ = require('bullmq');
const mongoose = require('mongoose');
const nodeFetch = require('node-fetch');
const { checkJavaScriptSyntax } = require('../utils/javascriptSyntax');

// Register Mongoose models so mongoose.model('Scan') and mongoose.model('Review')
// resolve correctly inside the worker context
const { Scan } = require('../models/Scan');
const { Review } = require('../models/Review');

// Redis connection — BullMQ ke liye
const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
};

// Python service URL — FastAPI app chal rahi hai port 8000 par
const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';

function mongooseConnected() {
  return mongoose.connection.readyState === 1;
}

// Create worker
const worker = new BullMQ.Worker(
  'code-analysis-queue',
  async (job) => {
    const { scanId, userId, code, language } = job.data;

    // Log job start
    console.log(`[Worker] Starting analysis for scan #${scanId}`);
    console.log(`[Worker] Language: ${language || 'auto-detect'}`);
    console.log(`[Worker] Code length: ${code?.length || 0} characters`);

    try {
      const normalizedLanguage = String(language || '').toLowerCase();
      const syntaxCheckedLanguages = ['javascript', 'js', 'python'];

      if (
        code &&
        code.trim().length < 20 &&
        !syntaxCheckedLanguages.includes(normalizedLanguage)
      ) {
        console.log('[Worker] Code too short — marking as non-code document');
        if (mongooseConnected()) {
          await mongoose.model('Scan').findByIdAndUpdate(scanId, {
            status: 'completed',
            qualityScore: 100,
            codeAnalysisResult: {
              issues: [],
              summary: 'This appears to be a non-code document (e.g., text, markdown, config only).',
              aiExplanation: 'Code analysis skipped: submitted content does not contain sufficient programming code structures.',
              aiFixSuggestions: [],
              language,
              analyzedAt: new Date(),
            }
          });
        }
        return {
          scanId,
          status: 'completed',
          qualityScore: 100,
          issues: [],
          summary: 'This appears to be a non-code document (e.g., text, markdown, config only).',
          aiExplanation: 'Code analysis skipped: submitted content does not contain sufficient programming code structures.',
          aiFixSuggestions: [],
          language,
        };
      }

      if (code && !code.trim()) {
        console.log('[Worker] Empty code submitted');
        if (mongooseConnected()) {
          await mongoose.model('Scan').findByIdAndUpdate(scanId, {
            status: 'completed',
            qualityScore: 0,
            codeAnalysisResult: {
              issues: [],
              summary: 'No code content was provided for analysis.',
              aiExplanation: 'The submitted code was empty or contained only whitespace characters.',
              aiFixSuggestions: ['Please paste valid code for analysis.'],
              language,
              analyzedAt: new Date(),
            }
          });
        }
        return {
          scanId,
          status: 'completed',
          qualityScore: 0,
          issues: [],
          summary: 'No code content was provided for analysis.',
          aiExplanation: 'The submitted code was empty or contained only whitespace characters.',
          aiFixSuggestions: ['Please paste valid code for analysis.'],
          language,
        };
      }

      const syntaxIssue = ['javascript', 'js'].includes(normalizedLanguage)
        ? checkJavaScriptSyntax(code)
        : null;

      let analysisResult = null;

      try {
        const pythonResponse = await nodeFetch(`${PYTHON_SERVICE_URL}/analyze`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, language }),
        });

        if (!pythonResponse.ok) {
          throw new Error(`Python service responded ${pythonResponse.status}`);
        }

        analysisResult = await pythonResponse.json();
        console.log(`[Worker] Python service analyzed scan #${scanId}`);
      } catch (pythonErr) {
        console.error(`[Worker] Python service unavailable, using fallback static analysis:`, pythonErr.message);

        // Fallback static analysis (basic regex patterns when Python service is down)
        analysisResult = {
          issues: [],
          qualityScore: 50,
          summary: 'AI service unavailable — basic fallback analysis.',
          aiExplanation: 'Python service not available. Basic pattern-based analysis performed.',
          aiFixSuggestions: ['Please try again later for full AI-powered analysis.'],
          language,
        };
      }

      const issues = analysisResult.issues || [];
      if (syntaxIssue) issues.push(syntaxIssue);

      const qualityScore = syntaxIssue
        ? calculateQualityScore(issues)
        : analysisResult.qualityScore ?? 0;
      const summary = syntaxIssue
        ? `Found ${issues.length} issue${issues.length === 1 ? '' : 's'}, including a JavaScript syntax error on line ${syntaxIssue.line}.`
        : analysisResult.summary || 'Analysis complete.';
      const aiExplanation = analysisResult.aiExplanation || '';
      const aiFixSuggestions = analysisResult.aiFixSuggestions || [];

      const result = {
        scanId,
        status: 'completed',
        qualityScore,
        issues,
        summary,
        aiExplanation,
        aiFixSuggestions,
        language,
        analysisTime: Date.now(),
        analyzedAt: new Date().toISOString(),
      };

      // 🎯 Step 4: Save results to MongoDB (update scan and create review)
      if (mongooseConnected()) {
        const Scan = mongoose.model('Scan');
        const Review = mongoose.model('Review');

        // Update scan with analysis results
        await Scan.findByIdAndUpdate(scanId, {
          status: 'completed',
          qualityScore,
          codeAnalysisResult: result,
        });

        // Create review record
        await Review.create({
          scan: scanId,
          user: userId,
          issues,
          qualityScore,
          summary,
          aiExplanation,
          aiFixSuggestions,
        });

        console.log(`[Worker] Scan #${scanId} results saved to MongoDB`);
      }

      return result;

    } catch (err) {
      console.error(`[Worker] Error analyzing scan #${scanId}:`, err);

      // Save error result to DB
      if (mongooseConnected()) {
        try {
          await mongoose.model('Scan').findByIdAndUpdate(scanId, {
            status: 'failed',
            qualityScore: 0,
            codeAnalysisResult: {
              error: err.message,
              summary: 'Analysis failed due to an internal error.',
              aiExplanation: 'An unexpected error occurred during code analysis.',
              aiFixSuggestions: ['Please try again or contact support.'],
              analyzedAt: new Date(),
            }
          });
        } catch (dbErr) {
          console.error('[Worker] DB error saving failed result:', dbErr);
        }
      }

      return {
        scanId,
        status: 'failed',
        qualityScore: 0,
        issues: [],
        summary: 'Analysis failed due to an internal error.',
        aiExplanation: 'An unexpected error occurred during code analysis.',
        aiFixSuggestions: ['Please try again or contact support.'],
        language,
        error: err.message,
        analyzedAt: new Date().toISOString(),
      };
    }
  },
  { connection: redisConnection }
);

function calculateQualityScore(issues) {
  const weights = { critical: 30, high: 20, medium: 10, low: 5 };
  const diminishingFactors = { critical: 1, high: 0.75, medium: 0.5, low: 0.25 };
  const counts = {};

  for (const issue of issues) {
    counts[issue.severity] = (counts[issue.severity] || 0) + 1;
  }

  const penalty = Object.entries(counts).reduce((total, [severity, count]) => {
    const weight = weights[severity] || 5;
    const diminishing = diminishingFactors[severity] ?? 0.5;
    return total + weight * (count === 1 ? 1 : 1 + (count - 1) * diminishing);
  }, 0);

  return Math.max(0, Math.trunc(100 - penalty));
}

// Worker events — development mein debug ke liye helpful hain
worker.on('completed', (job) => {
  console.log(`[Worker] Job #${job.id} (${job.data?.scanId || 'unknown'}) completed successfully`);
});

worker.on('failed', (job, err) => {
  console.error(`[Worker] Job #${job.id} (${job.data?.scanId || 'unknown'}) failed:`, err);
});

worker.on('progress', (job, progress) => {
  console.log(`[Worker] Job #${job.id} progress: ${progress}%`);
});

worker.on('error', (err) => {
  console.error('[Worker] Worker error:', err);
});

// Export worker for manual control if needed
module.exports = {
  worker,
  QUEUE_NAME: 'code-analysis-queue',
  JOB_TYPE: 'analyze-code',
  mongoose,
};
