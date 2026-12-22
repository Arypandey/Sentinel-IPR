'use strict';

const { spawnSync } = require('node:child_process');

function checkJavaScriptSyntax(code) {
  const result = spawnSync(
    process.execPath,
    ['--check', '--input-type=module', '-'],
    {
      input: code,
      encoding: 'utf8',
      timeout: 2000,
      maxBuffer: 1024 * 1024,
    }
  );

  if (result.error) {
    if (result.error.code === 'ETIMEDOUT') {
      throw new Error('JavaScript syntax check exceeded its time limit');
    }
    throw result.error;
  }

  if (result.status === 0) return null;

  const diagnostic = result.stderr || '';
  const line = Number(diagnostic.match(/^\[stdin\]:(\d+)/m)?.[1] || 1);
  const description =
    diagnostic.match(/SyntaxError:\s*(.+)/)?.[1] || 'JavaScript parser rejected this code.';

  return {
    type: 'bug',
    severity: 'high',
    title: 'JavaScript syntax error',
    description,
    line,
    suggestion: 'Fix the syntax error before relying on this code.',
  };
}

module.exports = { checkJavaScriptSyntax };
