'use strict';

const assert = require('node:assert/strict');
const { beforeEach, test } = require('node:test');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { changePassword } = require('../controllers/authController');

const userId = 'user-42';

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

beforeEach(async () => {
  mongoose.connection.readyState = 0;
  global.__sentinelMemory = {
    users: [{
      id: userId,
      email: 'person@example.com',
      password: await bcrypt.hash('current-pass', 4),
    }],
  };
});

test('changePassword updates the signed-in user after checking email and current password', async () => {
  const res = createResponse();
  await changePassword({
    user: { id: userId },
    body: {
      email: ' PERSON@example.com ',
      currentPassword: 'current-pass',
      newPassword: 'new-password',
    },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.message, 'Password changed successfully');
  assert.equal(await bcrypt.compare('new-password', global.__sentinelMemory.users[0].password), true);
});

test('changePassword rejects incorrect current credentials without changing the password', async () => {
  const originalHash = global.__sentinelMemory.users[0].password;
  const res = createResponse();
  await changePassword({
    user: { id: userId },
    body: {
      email: 'person@example.com',
      currentPassword: 'wrong-password',
      newPassword: 'new-password',
    },
  }, res);

  assert.equal(res.statusCode, 401);
  assert.equal(global.__sentinelMemory.users[0].password, originalHash);
});
