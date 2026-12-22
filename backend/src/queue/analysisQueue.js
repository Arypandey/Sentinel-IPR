// queue/analysisQueue.js — BullMQ queue setup for background code analysis
// Yeh file ek BullMQ queue create karti hai jisme scan jobs daale jayein aur worker unhein process karega

const { Queue } = require('bullmq');
const { createBullBoard } = require('@bull-board/api');
const { BullMQAdapter } = require('@bull-board/api/bullMQAdapter');
const { ExpressAdapter } = require('@bull-board/express');

// Redis connection configuration
// Redis ek in-memory data store hai jo queue jobs ke liye use hota hai
const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
};

// Queue name — isi naam se worker jobs listen karega
const QUEUE_NAME = 'code-analysis-queue';

// Job type — sabhi jobs isi type ki hongi
const JOB_TYPE = 'analyze-code';

// Create the BullMQ queue
// Queue ek buffer ki tarah kaam karti hai — jobs yahan store hoti hain jab tak worker unhein process nahi karta
const analysisQueue = new Queue(QUEUE_NAME, { connection });

// Bull Board setup — yeh dashboard banata hai taake queue ko UI se dekh saken
// Production mein yeh optional hai, development mein helpful hai
const serverAdapter = new ExpressAdapter();
createBullBoard({
  queues: [new BullMQAdapter(analysisQueue)],
  serverAdapter,
});

// Add a new analysis job to the queue
// data: scan ki puri details (user ID, code, language, etc.)
// opts: job options like attempts (retry count), delay, etc.
async function addAnalysisJob(data, opts = {}) {
  const defaultOpts = {
    attempts: 3, // Agar job fail ho to 3 baar try karein
    removeOnComplete: 100, // Complete hone wale jobs mein se sirf 100 yaad rakhein
    removeOnFail: 50, // Fail hone wale jobs mein se sirf 50 yaad rakhein
    ...opts,
  };

  const job = await analysisQueue.add(JOB_TYPE, data, defaultOpts);
  return job;
}

// Get job status by job ID
// Frontend yeh call karega taake pata chale scan abhi pending hai ya complete
async function getJobStatus(jobId) {
  const job = await analysisQueue.getJob(jobId);
  if (!job) return null;
  return {
    id: job.id,
    status: await job.getState(),
    progress: job.progress,
    data: job.data,
    returnvalue: job.returnvalue,
    failedReason: job.failedReason,
  };
}

module.exports = {
  analysisQueue,
  serverAdapter,
  addAnalysisJob,
  getJobStatus,
  QUEUE_NAME,
  JOB_TYPE,
};
