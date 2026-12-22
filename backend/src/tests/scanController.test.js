'use strict';

const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const mongoose = require('mongoose');
const { analysisQueue } = require('../queue/analysisQueue');
const {
  analyzeCode,
  createScan,
  listScans,
  getScan,
  deleteScan,
} = require('../controllers/scanController');
const { checkJavaScriptSyntax } = require('../utils/javascriptSyntax');

const userId = 'user-123';

function createResponse() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

async function call(handler, req) {
  const res = createResponse();
  await handler(req, res);
  return res;
}

beforeEach(() => {
  mongoose.connection.readyState = 0;
  global.__sentinelMemory = {
    users: [],
    scans: [],
    reviews: [],
    nextUserId: 1,
    nextScanId: 1,
    nextReviewId: 1,
  };
});

after(async () => {
  await analysisQueue.close();
});

test('analyzeCode reports eval usage with a source line', () => {
  const result = analyzeCode('const result = eval(input);', 'javascript');
  const issue = result.issues.find((item) => item.title.includes('eval'));

  assert.ok(issue);
  assert.equal(issue.line, 1);
  assert.ok(result.qualityScore < 100);
});

test('JavaScript syntax validation detects errors without executing code', () => {
  const invalid = checkJavaScriptSyntax('const answer = 1;\nconst result = ;');
  const valid = checkJavaScriptSyntax('throw new Error(1);');

  assert.equal(invalid.title, 'JavaScript syntax error');
  assert.equal(invalid.line, 2);
  assert.equal(valid, null);
});

test('createScan analyzes and stores scans when MongoDB is unavailable', async () => {
  const res = await call(createScan, {
    body: {
      title: 'Fallback scan',
      language: 'javascript',
      code: 'const result = eval(input);',
    },
    user: { id: userId },
  });

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.scan.id, '1');
  assert.equal(res.body.scan.status, 'completed');
  assert.ok(res.body.review.issues.some((issue) => issue.title.includes('eval')));
  assert.equal(global.__sentinelMemory.scans[0].qualityScore, res.body.review.qualityScore);
});

test('createScan rejects a missing code value', async () => {
  const res = await call(createScan, {
    body: { title: 'Missing code' },
    user: { id: userId },
  });

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, 'Code is required');
});

test('list, get, and delete only operate on the selected user scan', async () => {
  global.__sentinelMemory.scans.push({
    id: 'scan-1',
    user: userId,
    title: 'Saved scan',
    language: 'javascript',
    code: 'const value = 1;',
    status: 'completed',
    createdAt: new Date(),
  });
  global.__sentinelMemory.reviews.push({
    id: 'review-1',
    scan: 'scan-1',
    user: userId,
    issues: [],
    qualityScore: 100,
    summary: 'No issues detected.',
  });

  const req = { user: { id: userId }, params: { id: 'scan-1' } };
  const listRes = await call(listScans, req);
  const getRes = await call(getScan, req);
  const deleteRes = await call(deleteScan, req);

  assert.equal(listRes.body.scans.length, 1);
  assert.equal(getRes.body.scan.id, 'scan-1');
  assert.equal(getRes.body.review.id, 'review-1');
  assert.equal(deleteRes.statusCode, 200);
  assert.equal(global.__sentinelMemory.scans.length, 0);
  assert.equal(global.__sentinelMemory.reviews.length, 0);
});
