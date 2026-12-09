/**
 * CANIFA WMS - TEST SUITE CHO GIAI ĐOẠN 1: NỀN TẢNG UI TOÀN HỆ THỐNG
 * Kiểm thử chi tiết:
 * 1. Đóng/mở Sidebar, icon toggle ở góc phải sidebar, ghi nhớ localStorage
 * 2. Responsive layout & In-card scrolling (khóa cuộn cửa sổ, cuộn nội bộ bảng, sticky header)
 * 3. Căn chỉnh icon và text trên nút bấm (Image 3)
 * 4. Chống tràn viền nội dung dài / select trong modal (Image 2)
 * 5. Tính nhất quán giao diện giữa các module
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

test('Giai đoạn 1 - Nền tảng UI: 1. Kiểm tra Sidebar đóng/mở & Icon góc phải', () => {
  const sharedJs = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');
  assert.ok(sharedJs.includes('toggleSidebar()'), 'CanifaUI must have toggleSidebar() method');
  assert.ok(sharedJs.includes('canifaSidebarToggleBtn'), 'Sidebar must include toggle button #canifaSidebarToggleBtn');
  assert.ok(sharedJs.includes('canifa_sidebar_collapsed'), 'Sidebar collapse state must be persisted in localStorage');

  // Simulate lightweight browser environment
  const mockStorage = {};
  const mockElements = {};
  
  const mockSidebar = {
    classList: {
      classes: new Set(),
      add(c) { this.classes.add(c); },
      remove(c) { this.classes.delete(c); },
      toggle(c) {
        if (this.classes.has(c)) { this.classes.delete(c); return false; }
        this.classes.add(c); return true;
      },
      contains(c) { return this.classes.has(c); }
    },
    innerHTML: ''
  };

  const mockToggleBtn = {
    innerHTML: '',
    title: '',
    setAttribute(k, v) { this[k] = v; }
  };

  mockElements['aside.sidebar'] = mockSidebar;
  mockElements['canifaSidebarToggleBtn'] = mockToggleBtn;

  global.localStorage = {
    getItem: (k) => mockStorage[k] || null,
    setItem: (k, v) => { mockStorage[k] = String(v); }
  };
  global.sessionStorage = global.localStorage;
  global.document = {
    getElementById: (id) => mockElements[id] || null,
    querySelector: (sel) => mockElements[sel] || null,
    createElement: (tag) => ({ id: '', innerHTML: '' }),
    head: { appendChild: () => {} },
    body: { classList: mockSidebar.classList }
  };
  global.window = global;

  // Load shared_store
  delete require.cache[require.resolve('../FE/shared_store.js')];
  require('../FE/shared_store.js');

  assert.ok(global.CanifaUI && typeof global.CanifaUI.toggleSidebar === 'function', 'CanifaUI.toggleSidebar must be defined');

  // Initial call initStandardLayout
  global.CanifaUI.initStandardLayout('inventory', 'purchase_orders');
  assert.strictEqual(mockSidebar.classList.contains('collapsed'), false, 'Initially sidebar not collapsed');
  assert.ok(mockSidebar.innerHTML.includes('id="canifaSidebarToggleBtn"'), 'Sidebar HTML must include toggle button');
  assert.ok(mockSidebar.innerHTML.includes('fa-angles-left'), 'Initial button icon must be angles-left');

  // Toggle collapsed
  global.CanifaUI.toggleSidebar();
  assert.strictEqual(mockSidebar.classList.contains('collapsed'), true, 'Sidebar must be collapsed after toggle');
  assert.strictEqual(global.localStorage.getItem('canifa_sidebar_collapsed'), '1', 'localStorage must remember collapsed = 1');
  assert.ok(mockToggleBtn.innerHTML.includes('fa-angles-right'), 'Toggle button must show fa-angles-right when collapsed');

  // Toggle expand again
  global.CanifaUI.toggleSidebar();
  assert.strictEqual(mockSidebar.classList.contains('collapsed'), false, 'Sidebar must be expanded after 2nd toggle');
  assert.strictEqual(global.localStorage.getItem('canifa_sidebar_collapsed'), '0', 'localStorage must remember collapsed = 0');
  assert.ok(mockToggleBtn.innerHTML.includes('fa-angles-left'), 'Toggle button must show fa-angles-left when expanded');
});

test('Giai đoạn 1 - Nền tảng UI: 2. Kiểm tra CSS Responsive & In-card Scrolling', () => {
  const sharedJs = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');
  assert.ok(sharedJs.includes('canifa-v4-standard-styles'), 'Must inject style tag #canifa-v4-standard-styles');

  // Box-sizing check
  assert.ok(sharedJs.includes('box-sizing: border-box !important'), 'CSS must enforce global box-sizing: border-box');
  // Body no scroll check
  assert.ok(sharedJs.includes('html, body') && sharedJs.includes('overflow: hidden !important'), 'Body must be locked from vertical window scrolling');
  // In-card scroll check
  assert.ok(sharedJs.includes('.card-table-wrapper') && sharedJs.includes('flex: 1 !important'), 'Card table wrapper must use flex: 1 for dynamic fit');
  assert.ok(sharedJs.includes('.table-responsive-box') && sharedJs.includes('overflow-y: auto !important'), 'Table responsive box must scroll internally');
  // Sticky table header check
  assert.ok(sharedJs.includes('position: sticky !important') && sharedJs.includes('top: 0 !important'), 'Table thead th must be sticky top: 0');
  // Collapsed sidebar width 64px
  assert.ok(sharedJs.includes('aside.sidebar.collapsed') && sharedJs.includes('width: 64px !important'), 'Collapsed sidebar must be 64px width');
  // Transition check
  assert.ok(sharedJs.includes('transition: width 0.22s'), 'Sidebar must have smooth width transition');
});

test('Giai đoạn 1 - Nền tảng UI: 3. Kiểm tra Căn chỉnh Button, Icon và Text (Image 3)', () => {
  const sharedJs = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');
  // Verify alignment styles
  assert.ok(sharedJs.includes('.btn-modal-cancel'), 'Button cancel class must be targeted');
  assert.ok(sharedJs.includes('display: inline-flex !important'), 'Buttons must use inline-flex');
  assert.ok(sharedJs.includes('align-items: center !important'), 'Buttons must align items center');
  assert.ok(sharedJs.includes('justify-content: center !important'), 'Buttons must justify content center');
  assert.ok(sharedJs.includes('gap: 6px !important'), 'Buttons must have consistent gap between icon and text');

  // Verify purchase_orders.html direct CSS
  const poHtml = fs.readFileSync(path.join(__dirname, '../FE/purchase_orders.html'), 'utf8');
  assert.ok(poHtml.includes('.btn-modal-cancel { height: 34px; padding: 0 16px; border: 1px solid var(--primary); background: #fff; color: var(--primary); border-radius: 6px; font-size: 13.5px; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px;'), 'purchase_orders.html must have aligned .btn-modal-cancel style');
});

test('Giai đoạn 1 - Nền tảng UI: 4. Kiểm tra Chống tràn viền Select / Input Modal (Image 2)', () => {
  const prodDetailHtml = fs.readFileSync(path.join(__dirname, '../FE/product_detail.html'), 'utf8');
  
  // Verify product_detail.html CSS has two-col overflow prevention
  assert.ok(prodDetailHtml.includes('.form-group.two-col > div {\n      min-width: 0;\n      overflow: hidden;\n    }'), 'product_detail.html must prevent two-col overflow');

  // Verify global CSS in shared_store.js
  const sharedJs = fs.readFileSync(path.join(__dirname, '../FE/shared_store.js'), 'utf8');
  assert.ok(sharedJs.includes('.form-group.two-col > div, .form-group.three-col > div'), 'Global CSS must prevent two-col/three-col overflow');
  assert.ok(sharedJs.includes('text-overflow: ellipsis !important'), 'Form controls must have text-overflow: ellipsis');
  assert.ok(sharedJs.includes('max-width: 100% !important'), 'Form controls must have max-width: 100%');
});

test('Giai đoạn 1 - Nền tảng UI: 5. Kiểm tra Tính nhất quán Layout trên các module chính', () => {
  const mainModules = [
    'category_list.html',
    'create_category.html',
    'create_product.html',
    'products_list.html',
    'product_detail.html',
    'inventory_list.html',
    'purchase_orders.html',
    'stock_receiving.html',
    'return_orders.html',
    'internal_export.html',
    'reports.html',
    'settings.html',
    'overview.html'
  ];

  for (const file of mainModules) {
    const content = fs.readFileSync(path.join(__dirname, '../FE', file), 'utf8');
    assert.ok(content.includes('<aside class="sidebar">'), `${file} must contain <aside class="sidebar">`);
    assert.ok(content.includes('initStandardLayout'), `${file} must invoke CanifaUI.initStandardLayout`);
  }
});
