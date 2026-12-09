/**
 * Test Suite Giai đoạn 3:
 * Chuẩn hóa Nút thao tác, Phân quyền, Header Chứng từ, Xuất/Nhập file & In/PDF
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// Mock browser
global.window = {};
global.document = {
  head: { appendChild: () => {} },
  getElementById: () => null,
  createElement: () => ({ style: {}, setAttribute: () => {}, innerHTML: '', appendChild: () => {} })
};
global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; }
};
global.sessionStorage = global.localStorage;

require('../FE/shared_store.js');
const CanifaUI = global.window.CanifaUI;
const CanifaStore = global.window.CanifaStore;
const CanifaPrint = global.window.CanifaPrint;

describe('Giai đoạn 3 - Chuẩn hóa Nút thao tác, Phân quyền, Header Chứng từ, Xuất/Nhập file & In/PDF', () => {

  test('1. Kiểm tra CSS căn chỉnh Button, Icon và Text chống đè chữ (Sửa lỗi Ảnh 3)', () => {
    const storeContent = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');
    assert.ok(storeContent.includes('display: inline-flex !important;'), 'Button phải có display inline-flex');
    assert.ok(storeContent.includes('align-items: center !important;'), 'Button phải có align-items center');
    assert.ok(storeContent.includes('gap: 6px !important;'), 'Button phải có gap 6px giữa icon và text');
    assert.ok(storeContent.includes('.btn-modal-cancel'), '.btn-modal-cancel phải được định dạng căn giữa icon text');
  });

  test('2. Kiểm tra Nút thao tác nằm trên thanh Header đầu trang trên chi tiết chứng từ', () => {
    // 1. PO detail header tools
    const poContent = fs.readFileSync(path.join(__dirname, '../FE/purchase_orders.html'), 'utf8');
    assert.ok(poContent.includes('id="btnApprovePO"') && poContent.includes('id="btnRejectPO"'), 'PO header tools có nút Duyệt và Từ chối');
    assert.ok(poContent.includes('id="btnClosePO"') && poContent.includes('id="btnCancelPO"'), 'PO header tools có nút Đóng đơn và Hủy đơn');

    // 2. PN detail header tools
    const pnContent = fs.readFileSync(path.join(__dirname, '../FE/stock_receiving.html'), 'utf8');
    assert.ok(pnContent.includes('id="btnApprovePN"') && pnContent.includes('id="btnRejectPN"'), 'PN header tools có nút Duyệt và Từ chối');

    // 3. Return detail top actions
    const retContent = fs.readFileSync(path.join(__dirname, '../FE/return_orders.html'), 'utf8');
    assert.ok(retContent.includes('id="boxDetailTopActions"'), 'Return detail có boxDetailTopActions ở đầu trang');
    assert.ok(!retContent.includes('1. NV Kho tiếp nhận vào Khu chờ xử lý'), 'Đã bỏ nút NV Kho tiếp nhận ở dưới bảng');

    // 4. Export detail top actions
    const expContent = fs.readFileSync(path.join(__dirname, '../FE/internal_export.html'), 'utf8');
    assert.ok(expContent.includes('id="boxDetailTopActions"'), 'Export detail có boxDetailTopActions ở đầu trang');
    assert.ok(!expContent.includes('Bước 2.1: Trưởng kho Duyệt cấp 1'), 'Đã chuẩn hóa nút duyệt header');
  });

  test('3. Kiểm tra Phân quyền: Trưởng kho không có nút "Tạo và duyệt"; Ban giám đốc toàn quyền', () => {
    // Phân quyền trong shared_store.js
    assert.strictEqual(CanifaStore.canApprove('warehouse_manager'), false, 'Trưởng kho không được duyệt');
    assert.strictEqual(CanifaStore.canApprove('accountant'), true, 'Kế toán được duyệt');
    assert.strictEqual(CanifaStore.canApprove('director'), true, 'Ban giám đốc được duyệt');

    assert.strictEqual(CanifaStore.canConfirm('director'), true, 'Ban giám đốc có quyền xác nhận');
    assert.strictEqual(CanifaStore.canConfirm('warehouse_manager'), true, 'Trưởng kho có quyền xác nhận');
    assert.strictEqual(CanifaStore.canConfirm('accountant'), false, 'Kế toán không xác nhận thực hiện');

    // Kiểm tra UI không hiển thị Tạo và duyệt cho warehouse_manager
    const poContent = fs.readFileSync(path.join(__dirname, '../FE/purchase_orders.html'), 'utf8');
    assert.ok(poContent.includes('warehouse_manager') && poContent.includes('btnSaveAndApprovePO'), 'PO form ẩn nút Tạo và duyệt đối với Trưởng kho');
  });

  test('4. Kiểm tra Header viên thuốc tham chiếu chứng từ nguồn', () => {
    const pnContent = fs.readFileSync(path.join(__dirname, '../FE/stock_receiving.html'), 'utf8');
    assert.ok(pnContent.includes('PO nguồn:'), 'Phiếu nhập có viên thuốc PO nguồn trên Header');

    const retContent = fs.readFileSync(path.join(__dirname, '../FE/return_orders.html'), 'utf8');
    assert.ok(retContent.includes('Phiếu nhập:') || retContent.includes('Phiếu nhập nguồn:'), 'Phiếu trả có viên thuốc Phiếu nhập nguồn trên Header');
  });

  test('5. Kiểm tra Đã bỏ nút Tải PDF trên toàn bộ module và sửa triệt để ẩn/hiện nút (Image 1, 2, 3)', () => {
    const poContent = fs.readFileSync(path.join(__dirname, '../FE/purchase_orders.html'), 'utf8');
    const pnContent = fs.readFileSync(path.join(__dirname, '../FE/stock_receiving.html'), 'utf8');
    const retContent = fs.readFileSync(path.join(__dirname, '../FE/return_orders.html'), 'utf8');
    const expContent = fs.readFileSync(path.join(__dirname, '../FE/internal_export.html'), 'utf8');
    const storeContent = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');

    // 1. Đã bỏ nút Tải PDF trên header của cả 4 module
    assert.ok(!poContent.includes('Tải PDF</span>'), 'PO đã bỏ nút Tải PDF');
    assert.ok(!pnContent.includes('Tải PDF</span>'), 'PN đã bỏ nút Tải PDF');
    assert.ok(!retContent.includes('Tải PDF</button>'), 'Return đã bỏ nút Tải PDF');
    assert.ok(!expContent.includes('Tải PDF</button>'), 'Export đã bỏ nút Tải PDF');

    // 2. CSS nút bấm không dùng !important ép inline-flex (Fix Image 1)
    assert.ok(storeContent.includes('[style*="display: none"]'), 'Có CSS ưu tiên tuyệt đối cho display: none');
    assert.ok(!storeContent.includes('.btn-modal-cancel, .bulk-action-btn {\n            display: inline-flex !important;'), 'Đã bỏ display: inline-flex !important ép nút hiện');

    // 3. Radio button không bị width 100% (Fix Image 2)
    assert.ok(storeContent.includes('input[type="radio"]'), 'Định dạng riêng cho radio button');
    assert.ok(storeContent.includes('input:not([type="checkbox"]):not([type="radio"])'), 'Loại trừ radio khỏi width 100%');

    // 4. card-table-wrapper không bị overflow: hidden chặn dropdown (Fix Image 3)
    assert.ok(storeContent.includes('.card-table-wrapper {\n            flex: 1 !important;\n            min-height: 0 !important;\n            height: auto !important;\n            max-height: 100% !important;\n            display: flex !important;\n            flex-direction: column !important;\n            overflow: visible !important;'), 'card-table-wrapper có overflow: visible cho dropdown nổi đè');
  });

  test('6. Kiểm tra Đồng bộ Xuất file & Nhập file trên tất cả module; Bỏ kiểm kê & lô HSD ở Tồn kho', () => {
    assert.ok(typeof CanifaUI.exportToCSV === 'function', 'CanifaUI.exportToCSV phải tồn tại');
    assert.ok(typeof CanifaUI.downloadSampleCSV === 'function', 'CanifaUI.downloadSampleCSV phải tồn tại');
    assert.ok(typeof CanifaUI.openImportModal === 'function', 'CanifaUI.openImportModal phải tồn tại');

    // Kiểm tra inventory_list.html không có nút Nhập file, không có Kiểm kê Q08, không có Danh sách lô - HSD
    const invContent = fs.readFileSync(path.join(__dirname, '../FE/inventory_list.html'), 'utf8');
    assert.ok(!invContent.includes('Nhập file</span>') && !invContent.includes('openImportModal'), 'inventory_list.html không được có nút Nhập file');
    assert.ok(!invContent.includes('Kiểm kê kho &amp; Điều chỉnh tồn'), 'inventory_list.html đã bỏ nút Kiểm kê kho & Điều chỉnh tồn (Q08)');
    assert.ok(!invContent.includes('Danh sách lô - HSD</span>'), 'inventory_list.html đã bỏ nút Danh sách lô - HSD');

    // Các trang khác có Xuất file
    const prodContent = fs.readFileSync(path.join(__dirname, '../FE/products_list.html'), 'utf8');
    assert.ok(prodContent.includes('Xuất file'), 'products_list.html có Xuất file');
    assert.ok(prodContent.includes('Nhập file'), 'products_list.html có Nhập file');
  });

  test('7. Kiểm tra Thuần tiếng Việt: "Phiếu trả hàng", "Trưởng kho", "Bộ phận nhận hàng"', () => {
    const retContent = fs.readFileSync(path.join(__dirname, '../FE/return_orders.html'), 'utf8');
    assert.ok(!retContent.includes('Trả hàng nhập'), 'return_orders.html không dùng thuật ngữ Trả hàng nhập');
    assert.ok(!retContent.includes('Hoàn trả hàng nhập'), 'return_orders.html không dùng Hoàn trả hàng nhập');

    const expContent = fs.readFileSync(path.join(__dirname, '../FE/internal_export.html'), 'utf8');
    assert.ok(expContent.includes('Bộ phận nhận hàng'), 'internal_export.html dùng Bộ phận nhận hàng');
    assert.ok(!expContent.includes('Bộ phận/nơi nhận'), 'internal_export.html không dùng Bộ phận/nơi nhận');
  });
});

