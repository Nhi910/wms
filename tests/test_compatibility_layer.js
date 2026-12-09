const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Compatibility adapter preserves legacy APIs for existing HTML pages', () => {
  setupTestEnvironment();
  require('../FE/shared_store.js');
  const store = global.window.CanifaStore;
  const ui = global.window.CanifaUI;

  assert.ok(typeof store.getCurrentUser === 'function');
  assert.ok(typeof store.setCurrentUserByRole === 'function');
  assert.ok(typeof store.hasPermission === 'function');
  assert.ok(typeof store.formatVND === 'function');
  assert.ok(typeof ui.renderUserHeaderWidget === 'function');
  assert.ok(typeof ui.showToast === 'function');
  assert.ok(typeof ui.resetDemo === 'function');

  // Kiểm tra format VND
  assert.strictEqual(store.formatVND(150000), '150,000₫');

  // Chuyển role sang accountant
  store.setCurrentUserByRole('accountant');
  assert.strictEqual(store.getCurrentUser().role, 'accountant');
  assert.strictEqual(store.hasPermission('approve_return'), true);
  assert.strictEqual(store.hasPermission('confirm_stock_in'), false); // Kế toán không xác nhận nhập kho
});
