const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Schema contains exactly 19 tables and seed data has 3 roles', () => {
  setupTestEnvironment();
  require('../FE/shared_store.js');
  const store = global.window.CanifaStore;
  assert.ok(store, 'CanifaStore must be attached to window');
  
  store.resetDemoData();
  const state = store.getState();
  
  const expectedTables = [
    'users', 'suppliers', 'departments', 'categories', 'warehouse_shelves',
    'products', 'purchase_orders', 'purchase_order_details', 'stock_receipts',
    'stock_receipt_details', 'product_units', 'internal_issues', 'internal_issue_details',
    'supplier_returns', 'supplier_return_details', 'inventory', 'inventory_logs',
    'notifications', 'audit_logs'
  ];
  
  expectedTables.forEach((table) => {
    assert.ok(Array.isArray(state[table]), `Table ${table} must be an array in state`);
  });

  // Kiểm tra 3 vai trò chuẩn
  assert.strictEqual(Object.keys(store.ROLE_INFO).length, 3, 'Must have exactly 3 roles');
  assert.ok(store.ROLE_INFO.warehouse_manager, 'Must have warehouse_manager');
  assert.ok(store.ROLE_INFO.accountant, 'Must have accountant');
  assert.ok(store.ROLE_INFO.director, 'Must have director');
  assert.strictEqual(store.ROLE_INFO.warehouse_staff, undefined, 'warehouse_staff must be removed');

  // Kiểm tra seed data: 3 users, 5 NCC, 3 bộ phận, 4 danh mục mẫu, 21 kệ kho
  assert.strictEqual(state.users.length, 3, 'Must have 3 users');
  assert.strictEqual(state.suppliers.length, 5, 'Must have 5 suppliers NCC001-NCC005');
  assert.strictEqual(state.departments.length, 3, 'Must have 3 departments KD, MKT, QC');
  assert.strictEqual(state.categories.length, 4, 'Must have 4 categories AO, QU, VD, PK');
  assert.strictEqual(state.warehouse_shelves.length, 21, 'Must have 21 shelves');
  
  // Kiểm tra kệ E01 (id 21)
  const e01 = state.warehouse_shelves.find(s => s.shelf_code === 'E01');
  assert.ok(e01, 'Shelf E01 must exist');
  assert.strictEqual(e01.zone_code, 'E');
});
