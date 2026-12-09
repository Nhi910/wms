const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Product Units generation and status transition GOOD <-> DEFECTIVE', () => {
  setupTestEnvironment();
  require('../FE/shared_store.js');
  const store = global.window.CanifaStore;
  store.resetDemoData();

  // Đăng nhập quyền Trưởng kho
  store.setCurrentUserByRole('warehouse_manager');

  // 1. Tạo SKU mẫu mới
  const prodRes = store.createProduct({
    sku: 'AO-9999-DE-S',
    name: 'Áo thun đen đặc biệt S',
    category_id: 1,
    primary_shelf_id: 1, // A01
    cost_price: 150000
  });
  assert.ok(prodRes.success, 'Create product must succeed');
  const productId = prodRes.product.product_id;

  // 2. Sinh units giả lập nhập kho 3 Đạt chuẩn tại A01, 2 Lỗi tại E01 (shelf_id 21)
  const units = store.generateProductUnits({
    product_id: productId,
    qty_good: 3,
    shelf_good_id: 1,
    qty_defective: 2,
    shelf_defect_id: 21,
    source_type: 'RECEIPT',
    source_receipt_id: 101,
    source_po_detail_id: 201,
    received_at: '2026-11-01 10:00:00'
  });
  assert.strictEqual(units.length, 5, 'Must generate 5 units');
  
  const inv = store.getInventorySummary(productId);
  assert.strictEqual(inv.available_quantity, 3, 'Available qty must be 3');
  assert.strictEqual(inv.defective_quantity, 2, 'Defective qty must be 2');

  // 3. Đổi trạng thái 1 unit từ GOOD -> DEFECTIVE (phải tự đổi vị trí sang E01)
  const goodUnit = units.find(u => u.status === 'GOOD');
  const changeRes1 = store.changeUnitStatus(goodUnit.unit_id, 'DEFECTIVE', 'Phát hiện xước vải trong kho');
  assert.ok(changeRes1.success, 'Change status to DEFECTIVE must succeed');
  
  const updatedUnit1 = store.getState().product_units.find(u => u.unit_id === goodUnit.unit_id);
  assert.strictEqual(updatedUnit1.status, 'DEFECTIVE');
  assert.strictEqual(updatedUnit1.current_shelf_id, 21, 'Must move to shelf E01 (id 21)');

  const inv2 = store.getInventorySummary(productId);
  assert.strictEqual(inv2.available_quantity, 2, 'Available qty drops to 2');
  assert.strictEqual(inv2.defective_quantity, 3, 'Defective qty increases to 3');

  // 4. Ngừng sử dụng SKU khi còn tồn kho phải bị CHẶN (VR-020)
  const deactRes = store.deactivateProduct(productId);
  assert.strictEqual(deactRes.success, false, 'Cannot deactivate SKU when inventory > 0');
});
