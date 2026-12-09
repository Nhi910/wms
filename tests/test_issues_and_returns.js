const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Internal Issue (PX) and Supplier Return (PTH) workflows', () => {
  setupTestEnvironment();
  require('../FE/shared_store.js');
  const store = global.window.CanifaStore;
  store.resetDemoData();

  // Khởi tạo hàng tồn: 10 GOOD tại A01, 5 DEFECTIVE tại E01 (từ PN receipt_id=10, NCC 1)
  store.createProduct({ sku: 'AO-0002-TR-M', name: 'Áo thun trắng M', category_id: 1, primary_shelf_id: 1, cost_price: 120000 });
  const units = store.generateProductUnits({
    product_id: 1,
    qty_good: 10,
    shelf_good_id: 1,
    qty_defective: 5,
    shelf_defect_id: 21,
    source_type: 'RECEIPT',
    source_receipt_id: 10,
    source_po_detail_id: 1,
    received_at: '2026-11-01 08:00:00'
  });

  // Tạo sẵn 1 PN nguồn giả lập trong state để thỏa mãn ràng buộc khóa ngoại của PTH
  store.getState().stock_receipts.push({
    receipt_id: 10,
    receipt_code: 'PN20261101010',
    supplier_id: 1,
    status: 'RECEIVED'
  });
  
  // --- TEST XUẤT KHO NỘI BỘ (PX) ---
  store.setCurrentUserByRole('warehouse_manager');
  const goodUnits = units.filter(u => u.status === 'GOOD').slice(0, 3);
  
  const issueRes = store.createIssue({
    department_id: 1, // Kinh doanh
    expected_date: '2026-11-02',
    purpose: 'Xuất hàng mẫu cho showroom trưng bày',
    unit_ids: goodUnits.map(u => u.unit_id)
  });
  assert.ok(issueRes.success, 'Create PX must succeed');
  const issueId = issueRes.issue.issue_id;

  store.setCurrentUserByRole('accountant');
  store.approveIssue(issueId);

  store.setCurrentUserByRole('warehouse_manager');
  const confIssue = store.confirmIssue(issueId, { actual_date: '2026-11-02' });
  assert.ok(confIssue.success, 'Confirm PX must succeed');

  // Kiểm tra tồn khả dụng giảm từ 10 xuống 7, unit status = ISSUED, current_shelf = null (Ngoài kho)
  const invAfterIssue = store.getInventorySummary(1);
  assert.strictEqual(invAfterIssue.available_quantity, 7);
  const issuedUnit = store.getState().product_units.find(u => u.unit_id === goodUnits[0].unit_id);
  assert.strictEqual(issuedUnit.status, 'ISSUED');
  assert.strictEqual(issuedUnit.current_shelf_id, null, 'Outside warehouse');

  // --- TEST TRẢ HÀNG NCC (PTH) ---
  const defectUnits = units.filter(u => u.status === 'DEFECTIVE').slice(0, 2);
  const returnRes = store.createReturn({
    supplier_id: 1,
    expected_date: '2026-11-03',
    reason: 'Hàng lỗi vải xơ chỉ',
    items: defectUnits.map(u => ({ unit_id: u.unit_id, receipt_detail_id: 1, unit_price: 120000 }))
  });
  assert.ok(returnRes.success, 'Create PTH must succeed');
  const returnId = returnRes.return_order.return_id;
  assert.strictEqual(returnRes.return_order.vat_rate, 0.10, 'VAT rate must be 10%');

  store.setCurrentUserByRole('accountant');
  store.approveReturn(returnId);

  store.setCurrentUserByRole('warehouse_manager');
  const confReturn = store.confirmReturn(returnId, { actual_date: '2026-11-03' });
  assert.ok(confReturn.success, 'Confirm PTH must succeed');

  // Kiểm tra tồn lỗi giảm từ 5 xuống 3, unit status = RETURNED, current_shelf = null (Ngoài kho)
  const invAfterReturn = store.getInventorySummary(1);
  assert.strictEqual(invAfterReturn.defective_quantity, 3);
  const returnedUnit = store.getState().product_units.find(u => u.unit_id === defectUnits[0].unit_id);
  assert.strictEqual(returnedUnit.status, 'RETURNED');
  assert.strictEqual(returnedUnit.current_shelf_id, null, 'Outside warehouse');
});
