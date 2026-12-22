const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { createScan, listScans, getScan, deleteScan } = require('../controllers/scanController');
const { addAnalysisJob, getJobStatus } = require('../queue/analysisQueue');

router.post('/', authMiddleware, createScan);
router.get('/', authMiddleware, listScans);
router.get('/:id', authMiddleware, getScan);
router.delete('/:id', authMiddleware, deleteScan);

// Add analysis job after scan creation — background mein chalayega
router.post('/:id/analyze', authMiddleware, async (req, res) => {
  try {
    const job = await addAnalysisJob({
      scanId: req.params.id,
      userId: req.user._id || req.user.id,
      code: req.body.code,
      language: req.body.language || 'auto',
    });

    // Return job ID immediately so frontend can poll for status
    res.json({
      message: 'Analysis job queued successfully',
      jobId: job.id,
      queue: job.queueName,
      status: job.state,
    });
  } catch (err) {
    console.error('Failed to queue analysis job:', err);
    res.status(500).json({ error: 'Failed to queue analysis job' });
  }
});

// Poll for analysis job status — frontend passes jobId as query param (returned from POST /analyze)
router.get('/analyze/status', authMiddleware, async (req, res) => {
  const { jobId } = req.query;
  if (!jobId) {
    return res.status(400).json({ error: 'jobId query parameter is required' });
  }
  try {
    const status = await getJobStatus(jobId);
    if (!status) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json({ status });
  } catch (err) {
    console.error('Failed to get job status:', err);
    res.status(500).json({ error: 'Failed to get job status' });
  }
});

module.exports = router;
