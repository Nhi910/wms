const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('PO and multi-batch PN flow with blocking rules', () => {
  setupTestEnvironment();
  require('../FE/shared_store.js');
  const store = global.window.CanifaStore;
  store.resetDemoData();

  // Đăng nhập quyền Trưởng kho
  store.setCurrentUserByRole('warehouse_manager');
  
  // 1. Lập PO đặt 100 chiếc Áo
  const poRes = store.createPO({
    supplier_id: 1,
    expected_delivery_date: '2026-11-10',
    notes: 'Đơn đặt hàng tháng 11',
    items: [{ product_id: 1, quantity_ordered: 100, unit_price: 100000 }]
  });
  assert.ok(poRes.success, 'Create PO must succeed');
  const poId = poRes.po.po_id;
  assert.strictEqual(poRes.po.status, 'PENDING_APPROVAL');
  assert.strictEqual(poRes.po.total_tax, 1000000, 'VAT 10% must be 1,000,000 VND');

  // 2. Kế toán duyệt PO
  store.setCurrentUserByRole('accountant');
  const appPo = store.approvePO(poId, 'Duyệt đơn mua');
  assert.ok(appPo.success);
  assert.strictEqual(store.getState().purchase_orders.find(p => p.po_id === poId).status, 'APPROVED');

  // 3. Lập PN đợt 1 nhận 60 chiếc (chặn nếu lập vượt 100 theo VR-003)
  store.setCurrentUserByRole('warehouse_manager');
  const overRcpt = store.createReceipt({
    po_id: poId,
    expected_date: '2026-11-05',
    items: [{ product_id: 1, quantity_good: 70, shelf_good_id: 1, quantity_defective: 40, shelf_defective_id: 21, unit_price: 100000 }]
  });
  assert.strictEqual(overRcpt.success, false, 'Must block receipt exceeding remaining PO qty (VR-003)');

  // Lập PN hợp lệ đợt 1: 50 Đạt chuẩn, 10 Lỗi
  const rcpt1Res = store.createReceipt({
    po_id: poId,
    expected_date: '2026-11-05',
    items: [{ product_id: 1, quantity_good: 50, shelf_good_id: 1, quantity_defective: 10, shelf_defective_id: 21, unit_price: 100000 }]
  });
  assert.ok(rcpt1Res.success, 'Create PN batch 1 must succeed');
  const rcpt1Id = rcpt1Res.receipt.receipt_id;

  // Chặn lập thêm PN đợt 2 khi đợt 1 chưa xong (VR-002)
  const blockedRcpt2 = store.createReceipt({
    po_id: poId,
    expected_date: '2026-11-06',
    items: [{ product_id: 1, quantity_good: 40, shelf_good_id: 1, quantity_defective: 0, shelf_defective_id: 21, unit_price: 100000 }]
  });
  assert.strictEqual(blockedRcpt2.success, false, 'Must block second active PN on same PO (VR-002)');

  // 4. Kế toán duyệt PN đợt 1
  store.setCurrentUserByRole('accountant');
  store.approveReceipt(rcpt1Id, 'Duyệt PN đợt 1');

  // 5. Trưởng kho xác nhận nhập kho đợt 1 (nếu xác nhận muộn phải yêu cầu lý do - VR-019)
  store.setCurrentUserByRole('warehouse_manager');
  const confRes = store.confirmReceipt(rcpt1Id, {
    actual_date: '2026-11-07', // Muộn hơn 2026-11-05
    late_reason: 'Xe NCC hỏng bánh trên đường vận chuyển'
  });
  assert.ok(confRes.success, 'Confirm receipt with late reason must succeed');

  // Kiểm tra: PO chuyển PARTIALLY_RECEIVED, tồn kho tăng đúng 50 GOOD, 10 DEFECTIVE
  const poAfter1 = store.getState().purchase_orders.find(p => p.po_id === poId);
  assert.strictEqual(poAfter1.status, 'PARTIALLY_RECEIVED');
  
  const inv = store.getInventorySummary(1);
  assert.strictEqual(inv.available_quantity, 50);
  assert.strictEqual(inv.defective_quantity, 10);

  // 6. Đóng đơn PO khi NCC không giao phần còn lại
  const closeRes = store.closePO(poId, 'NCC hết vải không thể giao tiếp 40 chiếc còn lại');
  assert.ok(closeRes.success, 'Close PO must succeed');
  assert.strictEqual(store.getState().purchase_orders.find(p => p.po_id === poId).status, 'CLOSED');
});
