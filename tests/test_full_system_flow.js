const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Full WMS V4 Business Process Simulation', () => {
  setupTestEnvironment();
  require('../FE/shared_store.js');
  const store = global.window.CanifaStore;
  store.resetDemoData();

  // 1. Khởi tạo SKU
  const p = store.createProduct({ sku: 'QU-0001-XA-L', name: 'Quần jeans xanh L', category_id: 2, primary_shelf_id: 7, cost_price: 250000 });
  const pId = p.product.product_id;

  // 2. Lập & Duyệt PO 50 chiếc
  store.setCurrentUserByRole('warehouse_manager');
  const po = store.createPO({ supplier_id: 2, expected_delivery_date: '2026-11-15', items: [{ product_id: pId, quantity_ordered: 50, unit_price: 250000 }] });
  store.setCurrentUserByRole('director'); // Ban giám đốc duyệt PO
  store.approvePO(po.po.po_id);

  // 3. Lập & Xác nhận PN: 45 Đạt chuẩn (kệ 7), 5 Lỗi (kệ 21)
  store.setCurrentUserByRole('warehouse_manager');
  const rcpt = store.createReceipt({
    po_id: po.po.po_id,
    expected_date: '2026-11-12',
    items: [{ product_id: pId, quantity_good: 45, shelf_good_id: 7, quantity_defective: 5, shelf_defective_id: 21, unit_price: 250000 }]
  });
  store.setCurrentUserByRole('accountant');
  store.approveReceipt(rcpt.receipt.receipt_id);
  store.setCurrentUserByRole('director'); // Ban giám đốc xác nhận nhập
  store.confirmReceipt(rcpt.receipt.receipt_id, { actual_date: '2026-11-12' });

  // Kiểm tra PO Hoàn thành (vì 45+5 = 50 đủ số đặt)
  assert.strictEqual(store.getState().purchase_orders.find(x => x.po_id === po.po.po_id).status, 'COMPLETED');

  // 4. Xuất kho nội bộ cho Marketing 5 chiếc
  const goodUnits = store.getState().product_units.filter(u => u.product_id === pId && u.status === 'GOOD').slice(0, 5);
  const px = store.createIssue({ department_id: 2, expected_date: '2026-11-13', purpose: 'Chụp ảnh chiến dịch mùa đông', unit_ids: goodUnits.map(u => u.unit_id) });
  store.setCurrentUserByRole('accountant');
  store.approveIssue(px.issue.issue_id);
  store.setCurrentUserByRole('warehouse_manager');
  store.confirmIssue(px.issue.issue_id, { actual_date: '2026-11-13' });

  // 5. Trả hàng NCC 5 chiếc lỗi
  const defectUnits = store.getState().product_units.filter(u => u.product_id === pId && u.status === 'DEFECTIVE');
  const pth = store.createReturn({
    supplier_id: 2,
    expected_date: '2026-11-14',
    reason: 'Đứt chỉ đường may sườn',
    items: defectUnits.map(u => ({ unit_id: u.unit_id, receipt_detail_id: rcpt.receipt.receipt_id, unit_price: 250000 }))
  });
  store.setCurrentUserByRole('director');
  store.approveReturn(pth.return_order.return_id);
  store.confirmReturn(pth.return_order.return_id, { actual_date: '2026-11-14' });

  // 6. Kiểm tra số dư cuối kỳ trong Inventory
  const finalInv = store.getInventorySummary(pId);
  assert.strictEqual(finalInv.available_quantity, 40, 'Available: 45 - 5 = 40');
  assert.strictEqual(finalInv.defective_quantity, 0, 'Defective: 5 - 5 = 0');
  assert.strictEqual(finalInv.average_unit_cost, 250000);

  // 7. Kiểm tra Sổ kho (Inventory_Logs) đã ghi đầy đủ các giao dịch
  const logs = store.getState().inventory_logs.filter(l => l.product_id === pId);
  assert.ok(logs.length >= 3, 'Must have logs for RECEIPT, ISSUE, and RETURN');
});
