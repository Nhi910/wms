/**
 * Test Suite: Đảm bảo toàn bộ 7 trang danh sách bảng dữ liệu
 * đều parse JavaScript hợp lệ và render đầy đủ dữ liệu (không bị trắng bảng hay lỗi cú pháp)
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

describe('Kiểm thử Render Bảng dữ liệu toàn hệ thống', () => {

  function runModule(file, fnName, tbodyId) {
    const dom = {
      elements: {},
      getElementById(id) {
        if (!this.elements[id]) {
          this.elements[id] = {
            id, style: {}, innerHTML: '', innerText: '', value: '', children: [],
            appendChild() {}, querySelectorAll() { return []; }, querySelector() { return null; },
            addEventListener() {}, classList: { add() {}, remove() {}, contains() { return false; } }
          };
        }
        return this.elements[id];
      },
      querySelectorAll() { return []; }, querySelector() { return null; },
      createElement() { return { style: {}, innerHTML: '', setAttribute() {}, appendChild() {}, classList: { add() {} } }; },
      addEventListener() {}
    };
    const win = {
      addEventListener() {}, location: { search: '' },
      localStorage: { getItem() { return null; }, setItem() {} },
      sessionStorage: { getItem() { return null; }, setItem() {} }
    };
    const context = {
      window: win, document: dom, localStorage: win.localStorage, sessionStorage: win.sessionStorage,
      console: console, setTimeout: setTimeout, clearTimeout: clearTimeout,
      parseInt: parseInt, parseFloat: parseFloat, Number: Number, Math: Math, Array: Array, Object: Object,
      encodeURIComponent: encodeURIComponent, decodeURIComponent: decodeURIComponent
    };
    vm.createContext(context);
    const sharedStoreCode = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');
    vm.runInContext(sharedStoreCode, context);
    context.CanifaStore = win.CanifaStore;
    context.CanifaUI = win.CanifaUI;

    const html = fs.readFileSync(path.join(__dirname, '../FE', file), 'utf8');
    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>[\s\S]*?<\/body>/i);
    assert.ok(scriptMatch, 'Phải tìm thấy thẻ script trong ' + file);
    vm.runInContext(scriptMatch[1], context);

    context[fnName]();
    const tb = dom.getElementById(tbodyId);
    const rows = (tb.innerHTML.match(/<tr/g) || []).length;
    return rows;
  }

  test('1. products_list.html render đầy đủ danh sách sản phẩm', () => {
    const rows = runModule('products_list.html', 'renderProductsTable', 'prodTableBody');
    assert.ok(rows > 0, `products_list.html phải render ra các dòng dữ liệu, thực tế: ${rows}`);
  });

  test('2. category_list.html render đầy đủ danh sách danh mục', () => {
    const rows = runModule('category_list.html', 'renderCategoriesTable', 'catTableBody');
    assert.ok(rows > 0, `category_list.html phải render ra các dòng dữ liệu, thực tế: ${rows}`);
  });

  test('3. inventory_list.html render đầy đủ danh mục tồn kho', () => {
    const rows = runModule('inventory_list.html', 'renderInventoryTable', 'invTableBody');
    assert.ok(rows > 0, `inventory_list.html phải render ra các dòng dữ liệu, thực tế: ${rows}`);
  });

  test('4. purchase_orders.html render đầy đủ đơn mua hàng PO', () => {
    const rows = runModule('purchase_orders.html', 'renderPOTable', 'poTableBody');
    assert.ok(rows > 0, `purchase_orders.html phải render ra các dòng dữ liệu, thực tế: ${rows}`);
  });

  test('5. stock_receiving.html render đầy đủ đơn nhập kho PN', () => {
    const rows = runModule('stock_receiving.html', 'renderReceivesTable', 'tableBodyReceives');
    assert.ok(rows > 0, `stock_receiving.html phải render ra các dòng dữ liệu, thực tế: ${rows}`);
  });

  test('6. return_orders.html render đầy đủ đơn trả hàng NCC PTH', () => {
    const rows = runModule('return_orders.html', 'renderReturnList', 'tbodyReturnList');
    assert.ok(rows > 0, `return_orders.html phải render ra các dòng dữ liệu, thực tế: ${rows}`);
  });

  test('7. internal_export.html render đầy đủ phiếu xuất nội bộ PX', () => {
    const rows = runModule('internal_export.html', 'renderExportList', 'tbodyExportList');
    assert.ok(rows > 0, `internal_export.html phải render ra các dòng dữ liệu, thực tế: ${rows}`);
  });
});

