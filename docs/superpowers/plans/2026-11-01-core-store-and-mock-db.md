# Canifa WMS Core Store & Relational Mock Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Chuẩn hóa toàn bộ `shared_store.js` thành Relational Mock Database Engine mô phỏng 19 bảng CSDL, tuân thủ 100% quy trình nghiệp vụ Canifa WMS V4 đã chốt và 28 quy tắc toàn vẹn dữ liệu (VR-001 -> VR-028), đồng thời duy trì Compatibility Layer để các trang HTML hiện tại không bị lỗi.

**Architecture:** Thiết kế theo mô hình Repository/Service Pattern in-memory lưu trữ trong `sessionStorage` (khóa `CANIFA_WMS_DB_V4`), tích hợp Transaction Controller thực thi các nghiệp vụ sinh ID cho `product_units`, tính giá vốn bình quân gia quyền di động, tự động cập nhật sổ kho và nhật ký audit, cùng Facade Adapter tương thích ngược với API cũ của `window.CanifaStore` và `window.CanifaUI`.

**Tech Stack:** JavaScript (ES6+), Web Storage API (`sessionStorage`), Node.js v24 (`node:test`, `node:assert` cho unit test automation), HTML5/CSS3.

## Global Constraints
- Tuân thủ 100% tài liệu quy trình nghiệp vụ `Canifa_quy_trinh_nghiep_vu_cap_nhat_v4_da_chot_cap_nhat.md` và 19 bảng trong `Thiet_ke_CSDL_Quan_ly_Kho_hoan_thien.docx`.
- Thực thi nghiêm ngặt 28 quy tắc toàn vẹn dữ liệu (VR-001 đến VR-028).
- Chỉ có 3 vai trò người dùng: `warehouse_manager` (Trưởng kho), `accountant` (Kế toán), `director` (Ban giám đốc). Tuyệt đối không tạo vai trò Nhân viên kho.
- Cắt bỏ hoàn toàn mọi tàn dư của Kiểm kê (Stocktake/Audit/Adjust), Nhận vượt PO (Over PO), và Tiêu hủy hàng (Quarantine Disposal).
- Đơn vị sản phẩm vật lý (`product_units`) có ID riêng biệt tự sinh khi xác nhận PN hoặc nạp tồn đầu kỳ.
- Thuế GTGT đầu vào cố định 10% cho PO và PTH; PN, PX, sổ kho và báo cáo dùng giá gốc chưa thuế. Không làm tròn giá trị tiền.
- Thời gian xác nhận thực tế tự động lấy UTC+7 của hệ thống; không cho phép lùi ngày; xác nhận muộn hơn ngày dự kiến bắt buộc nhập lý do.
- Giữ nguyên compatibility signatures của `window.CanifaStore` và `window.CanifaUI` để không gây lỗi trên các trang HTML hiện tại.

---

### Task 1: Thiết lập Test Harness môi trường Node.js cho `shared_store.js`

**Files:**
- Create: `tests/setup_test_env.js`
- Test: `tests/test_harness_sanity.js`

**Interfaces:**
- Produces: `setupTestEnvironment()` tạo global mocks (`window`, `sessionStorage`, `document`, `location`) cho Node.js.

- [x] **Step 1: Viết test harness sanity check**
Tạo file `tests/test_harness_sanity.js`:
```javascript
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
```

- [x] **Step 2: Chạy test để xác nhận test thất bại**
Chạy: `node tests/test_harness_sanity.js`
Kỳ vọng: FAIL do chưa có file `tests/setup_test_env.js`.

- [x] **Step 3: Viết mã cài đặt `tests/setup_test_env.js`**
Tạo file `tests/setup_test_env.js`:
```javascript
function setupTestEnvironment() {
  const store = {};
  global.sessionStorage = {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, val) => { store[key] = String(val); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]); }
  };

  global.window = global;
  global.location = { reload: () => {} };
  global.document = {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: (tag) => ({
      tagName: tag.toUpperCase(),
      style: {},
      classList: { add() {}, remove() {}, contains() { return false; } },
      setAttribute() {},
      appendChild() {},
      innerHTML: ''
    }),
    body: { appendChild() {} }
  };
}

module.exports = { setupTestEnvironment };
```

- [x] **Step 4: Chạy test để xác nhận test vượt qua**
Chạy: `node tests/test_harness_sanity.js`
Kỳ vọng: PASS (1 test completed).

---

### Task 2: Xây dựng Schema 19 bảng và Dữ liệu Seed khởi tạo chuẩn V4

**Files:**
- Modify: `shared_store.js`
- Test: `tests/test_schema_seed.js`

**Interfaces:**
- Consumes: `setupTestEnvironment()` từ `tests/setup_test_env.js`.
- Produces: `CanifaStore.getState()`, `CanifaStore.resetDemoData()`, `CanifaStore.ROLE_INFO` (3 vai trò).

- [x] **Step 1: Viết test kiểm tra Schema 19 bảng và Seed Data**
Tạo file `tests/test_schema_seed.js`:
```javascript
const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Schema contains exactly 19 tables and seed data has 3 roles', () => {
  setupTestEnvironment();
  require('../shared_store.js');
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
    assert.ok(Array.isArray(state[table]), `Table ${table} must be an array`);
  });

  // Kiểm tra 3 vai trò
  assert.strictEqual(Object.keys(store.ROLE_INFO).length, 3, 'Must have exactly 3 roles');
  assert.ok(store.ROLE_INFO.warehouse_manager, 'Must have warehouse_manager');
  assert.ok(store.ROLE_INFO.accountant, 'Must have accountant');
  assert.ok(store.ROLE_INFO.director, 'Must have director');
  assert.strictEqual(store.ROLE_INFO.warehouse_staff, undefined, 'warehouse_staff must be removed');

  // Kiểm tra seed data 5 NCC và 3 bộ phận
  assert.strictEqual(state.suppliers.length, 5, 'Must have 5 suppliers NCC001-NCC005');
  assert.strictEqual(state.departments.length, 3, 'Must have 3 departments KD, MKT, QC');
  assert.strictEqual(state.warehouse_shelves.length, 21, 'Must have 21 shelves A01-A06, B01-B05, C01-C04, D01-D05, E01');
});
```

- [x] **Step 2: Chạy test để xác nhận thất bại**
Chạy: `node tests/test_schema_seed.js`
Kỳ vọng: FAIL do `shared_store.js` hiện tại vẫn mang schema cũ (4 roles, thiếu các bảng chuẩn).

- [x] **Step 3: Cập nhật Schema & Initial State trong `shared_store.js`**
Chỉnh sửa `shared_store.js`:
- Thay đổi `STORAGE_KEY = 'CANIFA_WMS_DB_V4'`.
- Khai báo `ROLE_INFO` chỉ gồm 3 vai trò: `warehouse_manager`, `accountant`, `director`.
- Khởi tạo `getInitialState()` trả về object gồm đủ 19 bảng với cấu trúc trường đúng theo tài liệu CSDL.
- Seed data chuẩn:
  - `users`: `truongkho01` (Trần Minh Đức), `ketoan01` (Lê Thu Hà), `bgd01` (Nguyễn Văn An).
  - `suppliers`: `NCC001` đến `NCC005`.
  - `departments`: `KD`, `MKT`, `QC`.
  - `categories`: `AO`, `QU`, `VD`, `PK`.
  - `warehouse_shelves`: Khu A (A01-A06), Khu B (B01-B05), Khu C (C01-C04), Khu D (D01-D05), Khu E (E01).
  - `general_settings`: Công ty Canifa, KHO-HD01, tiền tệ VND, VAT 10%, min_alert_threshold = 5.

- [x] **Step 4: Chạy test để xác nhận vượt qua**
Chạy: `node tests/test_schema_seed.js`
Kỳ vọng: PASS (1 test completed).

---

### Task 3: State Management cho Products (SKU) và Product Units (ID cá thể)

**Files:**
- Modify: `shared_store.js`
- Test: `tests/test_products_and_units.js`

**Interfaces:**
- Produces:
  - `CanifaStore.createProduct(productData)`
  - `CanifaStore.updateProduct(productId, updateData)`
  - `CanifaStore.deactivateProduct(productId)` (VR-020)
  - `CanifaStore.generateProductUnits(params)` (VR-001, VR-004, VR-005, VR-025)
  - `CanifaStore.changeUnitStatus(unitId, newStatus, reason, targetShelfId)` (VR-006, VR-013, VR-014, VR-015, VR-028)
  - `CanifaStore.getInventorySummary(productId)`

- [x] **Step 1: Viết test kiểm tra Product, Product Units và đổi trạng thái ID**
Tạo file `tests/test_products_and_units.js`:
```javascript
const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Product Units generation and status transition GOOD <-> DEFECTIVE', () => {
  setupTestEnvironment();
  require('../shared_store.js');
  const store = global.window.CanifaStore;
  store.resetDemoData();

  // 1. Tạo SKU mẫu
  const prodRes = store.createProduct({
    sku: 'AO-0001-DE-S',
    name: 'Áo phông nam đen S',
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
```

- [x] **Step 2: Chạy test để xác nhận thất bại**
Chạy: `node tests/test_products_and_units.js`
Kỳ vọng: FAIL do các hàm nghiệp vụ chưa được định nghĩa.

- [x] **Step 3: Cài đặt logic Product & Product Units trong `shared_store.js`**
Thêm các hàm nghiệp vụ vào `CanifaStore`:
- `createProduct(data)`: Validate SKU không trùng, mã danh mục và kệ tồn tại; khởi tạo bản ghi trong bảng `inventory` với tồn = 0.
- `generateProductUnits(params)`: Sinh mã ID định dạng `UNIT-YYYYMMDD-XXXXX`; gán `status` (`GOOD`/`DEFECTIVE`), gán `current_shelf_id`; cập nhật `inventory` cho SKU.
- `changeUnitStatus(unitId, newStatus, reason, targetShelfId)`:
  - Chỉ cho đổi khi ID ở trạng thái trong kho (`GOOD` hoặc `DEFECTIVE`). Bắt buộc `reason`.
  - Nếu chuyển sang `DEFECTIVE`: Tự gán kệ E01 (`shelf_id = 21`).
  - Nếu chuyển sang `GOOD`: Bắt buộc chọn kệ A-D (mặc định kệ chính SKU).
  - Ghi bản ghi vào `inventory_logs` (loại `STATUS_CHANGE`) và `audit_logs`.
  - Cập nhật số lượng khả dụng/lỗi trong bảng `inventory` mà không thay đổi tổng số lượng vật lý hoặc tổng giá trị.
- `deactivateProduct(productId)`: Kiểm tra tồn kho (cả Đạt chuẩn và Lỗi) phải bằng 0 và không có PO/PN/PX/PTH liên quan đang chờ xử lý. Nếu vi phạm, trả về lỗi theo VR-020.

- [x] **Step 4: Chạy test để xác nhận vượt qua**
Chạy: `node tests/test_products_and_units.js`
Kỳ vọng: PASS (1 test completed).

---

### Task 4: Vòng đời Đơn mua hàng (PO) và Nhập kho nhiều đợt (PN)

**Files:**
- Modify: `shared_store.js`
- Test: `tests/test_po_and_receipts.js`

**Interfaces:**
- Produces:
  - `CanifaStore.createPO(poData)`
  - `CanifaStore.approvePO(poId, note)` / `rejectPO(poId, reason)` / `cancelPO(poId, reason)`
  - `CanifaStore.closePO(poId, reason)`
  - `CanifaStore.createReceipt(receiptData)` (VR-002, VR-003, VR-005)
  - `CanifaStore.approveReceipt(receiptId, note)` / `rejectReceipt(receiptId, reason)`
  - `CanifaStore.confirmReceipt(receiptId, confirmData)` (VR-016, VR-018, VR-019)

- [x] **Step 1: Viết test kiểm tra vòng đời PO và PN nhiều đợt**
Tạo file `tests/test_po_and_receipts.js`:
```javascript
const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('PO and multi-batch PN flow with blocking rules', () => {
  setupTestEnvironment();
  require('../shared_store.js');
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
```

- [x] **Step 2: Chạy test để xác nhận thất bại**
Chạy: `node tests/test_po_and_receipts.js`
Kỳ vọng: FAIL do các hàm PO và PN chưa cài đặt.

- [x] **Step 3: Cài đặt logic PO & PN trong `shared_store.js`**
Thêm các hàm nghiệp vụ:
- `createPO`, `editPO`, `deletePO`: Tính tổng tiền chưa thuế + 10% VAT; trạng thái ban đầu `PENDING_APPROVAL`.
- `approvePO`, `rejectPO`, `cancelPO`: Phân quyền (chỉ Kế toán / BGD). Hủy chỉ được thực hiện khi chưa có PN nào xác nhận.
- `createReceipt`: Kiểm tra quy tắc VR-002 (mỗi PO chỉ có tối đa 1 PN chưa kết thúc) và VR-003 (tổng số lượng các PN không vượt quá số lượng đặt còn lại). Tách 2 dòng Đạt chuẩn và Lỗi theo VR-005.
- `confirmReceipt`: Phân quyền (Trưởng kho / BGD). Kiểm tra ngày xác nhận UTC+7: Nếu trễ hơn ngày dự kiến thì bắt buộc có `late_reason` (VR-018, VR-019). Tự động sinh `product_units`, cập nhật `inventory`, ghi `inventory_logs` (nguồn `RECEIPT`, giá mua gốc chưa thuế), tính lại giá vốn bình quân gia quyền. Cập nhật trạng thái PO sang `COMPLETED` nếu đã nhận đủ 100%, hoặc `PARTIALLY_RECEIVED` nếu còn thiếu. Khóa chứng từ sau xác nhận (VR-016).
- `closePO`: Áp dụng cho PO đang ở `PARTIALLY_RECEIVED`. Bắt buộc nhập lý do đóng đơn.

- [x] **Step 4: Chạy test để xác nhận vượt qua**
Chạy: `node tests/test_po_and_receipts.js`
Kỳ vọng: PASS (1 test completed).

---

### Task 5: Vòng đời Xuất kho nội bộ (PX) và Trả hàng Nhà cung cấp (PTH)

**Files:**
- Modify: `shared_store.js`
- Test: `tests/test_issues_and_returns.js`

**Interfaces:**
- Produces:
  - `CanifaStore.createIssue(issueData)`
  - `CanifaStore.approveIssue(issueId)` / `rejectIssue(issueId, reason)` / `cancelIssue(issueId, reason)`
  - `CanifaStore.confirmIssue(issueId, confirmData)` (VR-007, VR-008, VR-016)
  - `CanifaStore.createReturn(returnData)` (VR-009, VR-010, VR-011, VR-012, VR-026)
  - `CanifaStore.approveReturn(returnId)` / `rejectReturn(returnId, reason)` / `cancelReturn(returnId, reason)`
  - `CanifaStore.confirmReturn(returnId, confirmData)` (VR-016, VR-018, VR-019)

- [x] **Step 1: Viết test kiểm tra Xuất kho PX và Trả hàng PTH**
Tạo file `tests/test_issues_and_returns.js`:
```javascript
const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Internal Issue (PX) and Supplier Return (PTH) workflows', () => {
  setupTestEnvironment();
  require('../shared_store.js');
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

  // Kiểm tra tồn khả dụng giảm từ 10 xuống 7, unit status = ISSUED, current_shelf = 0 (Ngoài kho)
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
```

- [x] **Step 2: Chạy test để xác nhận thất bại**
Chạy: `node tests/test_issues_and_returns.js`
Kỳ vọng: FAIL do các hàm PX và PTH chưa được định nghĩa.

- [x] **Step 3: Cài đặt logic PX & PTH trong `shared_store.js`**
Thêm các hàm nghiệp vụ:
- `createIssue`: Chọn bộ phận nhận (1 trong 3: KD, MKT, QC), lý do bắt buộc, danh sách `unit_ids`. Kiểm tra mọi ID phải ở trạng thái `GOOD`, đang trong kho A-D, chưa từng xuất/trả (VR-007, VR-008).
- `confirmIssue`: Chuyển các ID sang `ISSUED`, lưu vị trí hiện tại là `null` (Ngoài kho), ghi vị trí kho cuối cùng vào lịch sử. Giảm `available_quantity` trong `inventory`. Ghi sổ kho `inventory_logs` theo giá vốn bình quân gia quyền tại thời điểm xuất. Kiểm tra ngày xác nhận UTC+7 (VR-018, VR-019).
- `createReturn`: Chọn NCC, danh sách ID lỗi. Kiểm tra mọi ID phải ở trạng thái `DEFECTIVE` tại E01, có PN nguồn hợp lệ thuộc cùng NCC (VR-009, VR-010, VR-026), không phải tồn đầu kỳ (VR-012), không vượt hạn mức còn được phép trả của từng PN (VR-011). Tính VAT 10% cho tổng tiền trả NCC.
- `confirmReturn`: Chuyển các ID sang `RETURNED`, vị trí hiện tại `null` (Ngoài kho). Giảm `defective_quantity`. Ghi giảm sổ kho `inventory_logs` theo giá vốn bình quân gia quyền chưa thuế. Khóa chứng từ (VR-016).

- [x] **Step 4: Chạy test để xác nhận vượt qua**
Chạy: `node tests/test_issues_and_returns.js`
Kỳ vọng: PASS (1 test completed).

---

### Task 6: Xây dựng Compatibility Layer & UI Facade bảo vệ các trang HTML

**Files:**
- Modify: `shared_store.js`
- Test: `tests/test_compatibility_layer.js`

**Interfaces:**
- Produces:
  - `CanifaStore.getCurrentUser()`
  - `CanifaStore.setCurrentUserByRole(roleCode)`
  - `CanifaStore.hasPermission(permCode)`
  - `CanifaStore.formatVND(n)`
  - `CanifaStore.exportToCSV(filename, headers, rows)`
  - `CanifaStore.getState()` (Cung cấp các getter tương thích cho dashboard cũ)
  - `CanifaUI.renderUserHeaderWidget()`
  - `CanifaUI.showToast(msg, isError)`
  - `CanifaUI.resetDemo()`

- [x] **Step 1: Viết test cho Compatibility Adapter**
Tạo file `tests/test_compatibility_layer.js`:
```javascript
const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Compatibility adapter preserves legacy APIs for existing HTML pages', () => {
  setupTestEnvironment();
  require('../shared_store.js');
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
  assert.strictEqual(store.formatVND(150000), '150,000 ₫');

  // Chuyển role sang accountant
  store.setCurrentUserByRole('accountant');
  assert.strictEqual(store.getCurrentUser().role, 'accountant');
  assert.strictEqual(store.hasPermission('approve_po'), true);
  assert.strictEqual(store.hasPermission('confirm_stock_in'), false); // Kế toán không xác nhận nhập kho
});
```

- [x] **Step 2: Chạy test để kiểm tra lỗi hoặc thiếu sót**
Chạy: `node tests/test_compatibility_layer.js`
Kỳ vọng: PASS hoặc sửa các hàm adapter để hoàn toàn tương thích.

- [x] **Step 3: Hoàn thiện Compatibility Layer trong `shared_store.js`**
- Xây dựng getter ảo cho `state.products`, `state.orders` nếu các trang HTML cũ gọi thuộc tính này để lấy danh sách hiển thị.
- Đảm bảo widget `renderUserHeaderWidget()` hiển thị đúng 3 vai trò và nút "Reset Dữ Liệu Demo V4".

- [x] **Step 4: Chạy test để xác nhận vượt qua**
Chạy: `node tests/test_compatibility_layer.js`
Kỳ vọng: PASS (1 test completed).

---

### Task 7: Kiểm thử Tích hợp Toàn hệ thống (End-to-End Simulation)

**Files:**
- Create: `tests/test_full_system_flow.js`

- [x] **Step 1: Viết kịch bản test tích hợp toàn diện luồng V4**
Tạo file `tests/test_full_system_flow.js`:
```javascript
const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Full WMS V4 Business Process Simulation', () => {
  setupTestEnvironment();
  require('../shared_store.js');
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
```

- [x] **Step 2: Chạy toàn bộ test suite để xác minh chất lượng**
Chạy: `node --test tests/test_*.js`
Kỳ vọng: Toàn bộ các test cases đều PASS 100%.
