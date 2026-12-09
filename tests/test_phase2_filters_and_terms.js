/**
 * Canifa WMS - Test Suite Giai đoạn 2:
 * Chuẩn hóa component tìm kiếm, dropdown, bộ lọc và hiển thị thuật ngữ
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// Test harness mock
global.window = {};
global.document = {
  head: { appendChild: () => {} },
  getElementById: () => null,
  createElement: () => ({ style: {}, setAttribute: () => {}, innerHTML: '' })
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

describe('Giai đoạn 2 - Chuẩn hóa Component Bộ lọc, Dropdown và Thuật ngữ', () => {

  test('1. Kiểm tra Cột mã ID/Mã định danh luôn là Cột đầu tiên (Cột 1) trên tất cả module', () => {
    // 1. Products list: sku first, name second
    const prodContent = fs.readFileSync(path.join(__dirname, '../FE/products_list.html'), 'utf8');
    const prodColsMatch = prodContent.match(/const ALL_PROD_COLS = \[([\s\S]*?)\];/);
    assert.ok(prodColsMatch, 'ALL_PROD_COLS must exist in products_list.html');
    const prodFirstCol = prodColsMatch[1].match(/\{\s*key:\s*'([^']+)'/)[1];
    assert.strictEqual(prodFirstCol, 'sku', 'Cột 1 của products_list.html phải là sku (Mã SKU)');

    // 2. Category list: code first, name second
    const catContent = fs.readFileSync(path.join(__dirname, '../FE/category_list.html'), 'utf8');
    const catColsMatch = catContent.match(/const ALL_CAT_COLS = \[([\s\S]*?)\];/);
    assert.ok(catColsMatch, 'ALL_CAT_COLS must exist in category_list.html');
    const catFirstCol = catColsMatch[1].match(/\{\s*key:\s*'([^']+)'/)[1];
    assert.strictEqual(catFirstCol, 'code', 'Cột 1 của category_list.html phải là code (Mã danh mục)');

    // 3. Inventory list: sku first, name second
    const invContent = fs.readFileSync(path.join(__dirname, '../FE/inventory_list.html'), 'utf8');
    const invColsMatch = invContent.match(/const ALL_INV_COLS = \[([\s\S]*?)\];/);
    assert.ok(invColsMatch, 'ALL_INV_COLS must exist in inventory_list.html');
    const invFirstCol = invColsMatch[1].match(/\{\s*key:\s*'([^']+)'/)[1];
    assert.strictEqual(invFirstCol, 'sku', 'Cột 1 của inventory_list.html phải là sku (Mã SKU)');

    // 4. Purchase orders: code first
    const poContent = fs.readFileSync(path.join(__dirname, '../FE/purchase_orders.html'), 'utf8');
    const poColsMatch = poContent.match(/ALL_PO_COLS = \[([\s\S]*?)\];/);
    assert.ok(poColsMatch, 'ALL_PO_COLS must exist in purchase_orders.html');
    const poFirstCol = poColsMatch[1].match(/\{\s*key:\s*'([^']+)'/)[1];
    assert.strictEqual(poFirstCol, 'code', 'Cột 1 của purchase_orders.html phải là code (Mã đơn đặt)');

    // 5. Stock receiving: code first
    const recContent = fs.readFileSync(path.join(__dirname, '../FE/stock_receiving.html'), 'utf8');
    const recColsMatch = recContent.match(/ALL_LIST_COLUMNS = \[([\s\S]*?)\];/);
    assert.ok(recColsMatch, 'ALL_LIST_COLUMNS must exist in stock_receiving.html');
    const recFirstCol = recColsMatch[1].match(/\{\s*key:\s*'([^']+)'/)[1];
    assert.strictEqual(recFirstCol, 'code', 'Cột 1 của stock_receiving.html phải là code (Mã đơn nhập)');

    // 6. Return orders: code first
    const retContent = fs.readFileSync(path.join(__dirname, '../FE/return_orders.html'), 'utf8');
    const retColsMatch = retContent.match(/LIST_COLUMNS = \[([\s\S]*?)\];/);
    assert.ok(retColsMatch, 'LIST_COLUMNS must exist in return_orders.html');
    const retFirstCol = retColsMatch[1].match(/\{\s*key:\s*'([^']+)'/)[1];
    assert.strictEqual(retFirstCol, 'code', 'Cột 1 của return_orders.html phải là code (Mã đơn hoàn trả)');

    // 7. Internal export: code first
    const expContent = fs.readFileSync(path.join(__dirname, '../FE/internal_export.html'), 'utf8');
    const expColsMatch = expContent.match(/LIST_COLUMNS = \[([\s\S]*?)\];/);
    assert.ok(expColsMatch, 'LIST_COLUMNS must exist in internal_export.html');
    const expFirstCol = expColsMatch[1].match(/\{\s*key:\s*'([^']+)'/)[1];
    assert.strictEqual(expFirstCol, 'code', 'Cột 1 của internal_export.html phải là code (Mã phiếu xuất)');
  });

  test('2. Kiểm tra Đã loại bỏ hoàn toàn các tab trạng thái trùng lặp trên các module', () => {
    const prodContent = fs.readFileSync(path.join(__dirname, '../FE/products_list.html'), 'utf8');
    assert.ok(!prodContent.includes('tabProdAll'), 'products_list.html không còn tabProdAll trùng lặp');

    const catContent = fs.readFileSync(path.join(__dirname, '../FE/category_list.html'), 'utf8');
    assert.ok(!catContent.includes('tabCatAll'), 'category_list.html không còn tabCatAll trùng lặp');

    const invContent = fs.readFileSync(path.join(__dirname, '../FE/inventory_list.html'), 'utf8');
    assert.ok(!invContent.includes('tabInvAll'), 'inventory_list.html không còn tabInvAll trùng lặp');

    const poContent = fs.readFileSync(path.join(__dirname, '../FE/purchase_orders.html'), 'utf8');
    assert.ok(!poContent.includes('tabPoAll'), 'purchase_orders.html không còn tabPoAll trùng lặp');

    const recContent = fs.readFileSync(path.join(__dirname, '../FE/stock_receiving.html'), 'utf8');
    assert.ok(!recContent.includes('tabRecAll'), 'stock_receiving.html không còn tabRecAll trùng lặp');

    const expContent = fs.readFileSync(path.join(__dirname, '../FE/internal_export.html'), 'utf8');
    assert.ok(!expContent.includes('class="tabs-bar"'), 'internal_export.html không còn tabs-bar trùng lặp');
  });

  test('3. Kiểm tra CSS Dropdown thả xuống dưới, cuộn nội bộ tối đa 5 dòng (~185px)', () => {
    const storeContent = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');
    assert.ok(storeContent.includes('top: calc(100% + 4px) !important;'), 'Dropdown bắt buộc mở xuống dưới (top: calc(100% + 4px))');
    assert.ok(storeContent.includes('max-height: 185px !important;'), 'Danh sách checkbox dropdown có max-height: 185px (~5 dòng)');
    assert.ok(storeContent.includes('overflow-y: auto !important;'), 'Danh sách dropdown cuộn nội bộ khi nhiều hơn 5 dòng');
  });

  test('4. Kiểm tra Tìm kiếm linh hoạt không phân biệt hoa/thường, khớp chuỗi con bất kỳ (CanifaUI.matchKeyword)', () => {
    assert.ok(typeof CanifaUI.matchKeyword === 'function', 'CanifaUI.matchKeyword must exist');
    const targetCode = 'CANIFA-3AX26A001200-261015-0001';

    // Tìm tiền tố 'ca'
    assert.ok(CanifaUI.matchKeyword(targetCode, 'ca'), 'Tìm "ca" phải khớp');
    assert.ok(CanifaUI.matchKeyword(targetCode, 'CA'), 'Tìm "CA" phải khớp');

    // Tìm hậu tố '0001'
    assert.ok(CanifaUI.matchKeyword(targetCode, '0001'), 'Tìm "0001" phải khớp');

    // Tìm giữa chuỗi '3AX' hoặc '261015'
    assert.ok(CanifaUI.matchKeyword(targetCode, '3ax'), 'Tìm "3ax" phải khớp');
    assert.ok(CanifaUI.matchKeyword(targetCode, '261015'), 'Tìm "261015" phải khớp');

    // Tìm tiếng Việt không dấu
    assert.ok(CanifaUI.matchKeyword('Áo sơ mi oxford cộc tay', 'ao so mi'), 'Tìm không dấu "ao so mi" phải khớp');
    assert.ok(CanifaUI.matchKeyword('Đầm hoa nhí', 'dam'), 'Tìm "dam" phải khớp "Đầm"');
    assert.ok(!CanifaUI.matchKeyword(targetCode, 'xyz999'), 'Chuỗi không khớp phải trả về false');
  });

  test('5. Kiểm tra Mã chứng từ/Mã SKU có thể điều hướng, chữ xanh và gạch chân (.link-doc-ref)', () => {
    const storeContent = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');
    assert.ok(storeContent.includes('.link-doc-ref'), '.link-doc-ref class must be defined in shared_store.js');
    assert.ok(storeContent.includes('color: #0088ff !important;'), '.link-doc-ref phải có màu xanh #0088ff');
    assert.ok(storeContent.includes('text-decoration: underline !important;'), '.link-doc-ref phải có gạch chân');

    // Kiểm tra các file đã áp dụng link-doc-ref
    const prodContent = fs.readFileSync(path.join(__dirname, '../FE/products_list.html'), 'utf8');
    assert.ok(prodContent.includes('link-doc-ref'), 'products_list.html uses link-doc-ref for SKU');

    const invContent = fs.readFileSync(path.join(__dirname, '../FE/inventory_list.html'), 'utf8');
    assert.ok(invContent.includes('link-doc-ref'), 'inventory_list.html uses link-doc-ref for SKU');

    const poContent = fs.readFileSync(path.join(__dirname, '../FE/purchase_orders.html'), 'utf8');
    assert.ok(poContent.includes('link-doc-ref'), 'purchase_orders.html uses link-doc-ref');

    const recContent = fs.readFileSync(path.join(__dirname, '../FE/stock_receiving.html'), 'utf8');
    assert.ok(recContent.includes('link-doc-ref'), 'stock_receiving.html uses link-doc-ref');

    const retContent = fs.readFileSync(path.join(__dirname, '../FE/return_orders.html'), 'utf8');
    assert.ok(retContent.includes('link-doc-ref'), 'return_orders.html uses link-doc-ref');

    const expContent = fs.readFileSync(path.join(__dirname, '../FE/internal_export.html'), 'utf8');
    assert.ok(expContent.includes('link-doc-ref'), 'internal_export.html uses link-doc-ref');

    const detContent = fs.readFileSync(path.join(__dirname, '../FE/product_detail.html'), 'utf8');
    assert.ok(detContent.includes('link-doc-ref'), 'product_detail.html uses link-doc-ref for source PN');
  });

  test('6. Kiểm tra Bộ lọc ngày hỗ trợ chọn khoảng ngày tùy ý (Từ ngày - Đến ngày)', () => {
    const poContent = fs.readFileSync(path.join(__dirname, '../FE/purchase_orders.html'), 'utf8');
    assert.ok(poContent.includes('inpPoDateFrom') && poContent.includes('inpPoDateTo'), 'PO date filter has custom date inputs');

    const recContent = fs.readFileSync(path.join(__dirname, '../FE/stock_receiving.html'), 'utf8');
    assert.ok(recContent.includes('filterDateFrom') && recContent.includes('filterDateTo'), 'Receiving date filter has custom date inputs');

    const invContent = fs.readFileSync(path.join(__dirname, '../FE/inventory_list.html'), 'utf8');
    assert.ok(invContent.includes('inpInvDateFrom') && invContent.includes('inpInvDateTo'), 'Inventory date filter has custom date inputs');

    const expContent = fs.readFileSync(path.join(__dirname, '../FE/internal_export.html'), 'utf8');
    assert.ok(expContent.includes('inpExpDateFrom') && expContent.includes('inpExpDateTo'), 'Export date filter has custom date inputs');
  });

  test('7. Kiểm tra Đã xóa sạch mã Requirement (UC-..., BR...) và tiếng Anh trong ngoặc khỏi UI', () => {
    const feFiles = fs.readdirSync(path.join(__dirname, '../FE')).filter(f => f.endsWith('.html'));
    feFiles.forEach(f => {
      const content = fs.readFileSync(path.join(__dirname, '../FE', f), 'utf8');
      const ucOrBr = content.match(/(?:UC-[\w.-]+|BR[\w.-]+)/g);
      assert.strictEqual(ucOrBr, null, `File ${f} không được chứa mã Requirement thô (${ucOrBr})`);

      assert.ok(!content.includes('(Product Units)'), `File ${f} không được chứa (Product Units)`);
    });

    const detContent = fs.readFileSync(path.join(__dirname, '../FE/product_detail.html'), 'utf8');
    assert.ok(!detContent.includes('(active)'), 'product_detail.html không chứa (active)');
    assert.ok(!detContent.includes('(inactive)'), 'product_detail.html không chứa (inactive)');

    const invContent = fs.readFileSync(path.join(__dirname, '../FE/inventory_list.html'), 'utf8');
    assert.ok(!invContent.includes('(NV Kho)'), 'inventory_list.html không chứa (NV Kho)');
  });
});
