const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Test harness creates window and sessionStorage mocks', () => {
  setupTestEnvironment();
  assert.ok(global.window, 'global.window must be defined');
  assert.ok(global.sessionStorage, 'global.sessionStorage must be defined');
  
  global.sessionStorage.setItem('test_key', 'test_value');
  assert.strictEqual(global.sessionStorage.getItem('test_key'), 'test_value');
  global.sessionStorage.removeItem('test_key');
  assert.strictEqual(global.sessionStorage.getItem('test_key'), null);
});
