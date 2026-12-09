const { test, describe, before } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { setupTestEnvironment } = require('./setup_test_env');

describe('Canifa WMS V4 Refinements & User Feedback Validation', () => {
  before(() => {
    setupTestEnvironment();
    require('../FE/shared_store');
  });

  test('Rule 1: Only 3 roles in system (warehouse_manager, accountant, director) - NO warehouse_staff', () => {
    const roles = Object.keys(global.CanifaStore.ROLE_INFO);
    assert.deepStrictEqual(roles.sort(), ['accountant', 'director', 'warehouse_manager'].sort());
    assert.strictEqual(roles.includes('warehouse_staff'), false);

    const currentUser = global.CanifaStore.getCurrentUser();
    assert.notStrictEqual(currentUser.role, 'warehouse_staff');
    assert.ok(['warehouse_manager', 'accountant', 'director'].includes(currentUser.role));
  });

  test('Rule 2: SKU status strictly active ("Sử dụng") or inactive ("Không sử dụng")', () => {
    const prodListHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'products_list.html'), 'utf8');
    assert.ok(prodListHtml.includes('Sử dụng'), 'products_list.html must display "Sử dụng"');
    assert.ok(prodListHtml.includes('Không sử dụng'), 'products_list.html must display "Không sử dụng"');
    assert.ok(prodListHtml.includes('menuProdStatus'), 'Must have multi-select dropdown menuProdStatus for Sử dụng / Không sử dụng');
    assert.ok(!prodListHtml.includes('Đang kinh doanh'), 'Must NOT use "Đang kinh doanh"');
  });

  test('Rule 3: Create product form matches Image 1 (4-part SKU preview & zones A-D shelf)', () => {
    const createProdHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'create_product.html'), 'utf8');
    assert.ok(createProdHtml.includes('boxSkuPreview'), 'Must have SKU preview element id boxSkuPreview');
    assert.ok(createProdHtml.includes('AO-0001-DE-M'), 'Must have standard SKU preview format');
    assert.ok(createProdHtml.includes('A01'), 'Must include Zone A');
    assert.ok(createProdHtml.includes('cấm chọn E01'), 'Must explicitly forbid shelf E01 for standard SKU');
    assert.ok(!createProdHtml.includes('shopee'), 'Must not contain POS retail marketplace fields');
    assert.ok(!createProdHtml.includes('lazada'), 'Must not contain POS retail marketplace fields');
  });

  test('Rule 4: Category list opens Detail screen with info + SKU list and links to products_list.html', () => {
    const catListHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'category_list.html'), 'utf8');
    assert.ok(catListHtml.includes('viewCategoryDetail'), 'Must have viewCategoryDetail markup');
    assert.ok(catListHtml.includes('openCategoryDetail'), 'Must have openCategoryDetail function');
    assert.ok(catListHtml.includes('products_list.html?catCode='), 'Must link to products_list with catCode');
    assert.ok(catListHtml.includes('clickable-row'), 'Category rows must be clickable');
  });

  test('Rule 5: Row click opens detail across all listing screens', () => {
    const screens = [
      'FE/products_list.html',
      'FE/category_list.html',
      'FE/purchase_orders.html',
      'FE/stock_receiving.html',
      'FE/internal_export.html',
      'FE/return_orders.html'
    ];
    screens.forEach(filePath => {
      const content = fs.readFileSync(path.join(__dirname, '..', filePath), 'utf8');
      assert.ok(content.includes('clickable-row'), `${filePath} must have clickable-row on tr`);
      assert.ok(content.includes('cursor:pointer'), `${filePath} must have cursor:pointer for rows`);
    });
  });

  test('Rule 6: In-card scroll and sticky header in table listings', () => {
    const screens = [
      'FE/products_list.html',
      'FE/category_list.html',
      'FE/purchase_orders.html',
      'FE/stock_receiving.html',
      'FE/internal_export.html',
      'FE/return_orders.html'
    ];
    screens.forEach(filePath => {
      const content = fs.readFileSync(path.join(__dirname, '..', filePath), 'utf8');
      assert.ok(content.includes('card-table-wrapper'), `${filePath} must use card-table-wrapper`);
      assert.ok(content.includes('table-responsive-box'), `${filePath} must use table-responsive-box`);
    });
  });

  test('Rule 7: Return orders conforms to Image 2 (no Chi nhánh trả, no Tag card, no financial refund)', () => {
    const returnHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'return_orders.html'), 'utf8');
    assert.ok(!returnHtml.includes('<div class="card-header">Chi nhánh trả</div>'), 'Must not have Chi nhánh trả card');
    assert.ok(!returnHtml.includes('id="inpDetailTags"'), 'Must not have Tag input in detail');
    assert.ok(!returnHtml.includes('id="inpFormTags"'), 'Must not have Tag input in form');
    assert.ok(returnHtml.includes('downloadReturnPDF'), 'Must provide downloadReturnPDF');
  });

  test('Rule 8: Internal export conforms to Image 3 (no BOM/LSX, no Chi nhánh xuất, no Tag card)', () => {
    const exportHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'internal_export.html'), 'utf8');
    assert.ok(!exportHtml.includes('<strong id="lblDetailBranch">Cửa hàng chính</strong>'), 'Must not display Chi nhánh xuất in detail');
    assert.ok(!exportHtml.includes('<strong id="lblDetailRef" style="color:#0088ff;">LSX-2026-108</strong>'), 'Must not display LSX reference in detail');
    assert.ok(!exportHtml.includes('id="inpDetailTags"'), 'Must not have Tag input in detail');
    assert.ok(!exportHtml.includes('id="inpFormTags"'), 'Must not have Tag input in form');
    assert.ok(exportHtml.includes('downloadIssuePDF'), 'Must provide downloadIssuePDF');
  });

  test('Rule 9: Stock receiving print bug fixed (no conflicting @media print body * visibility hidden)', () => {
    const recHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'stock_receiving.html'), 'utf8');
    assert.ok(!recHtml.includes('body * { visibility: hidden !important; }'), 'Conflicting media print that hid body must be removed');
    assert.ok(recHtml.includes('downloadReceiptPDF'), 'Must have downloadReceiptPDF function');
  });

  test('Rule 10: Single line search & filter bar across all tables', () => {
    const screens = [
      'FE/products_list.html',
      'FE/category_list.html',
      'FE/purchase_orders.html',
      'FE/stock_receiving.html',
      'FE/internal_export.html',
      'FE/return_orders.html'
    ];
    screens.forEach(filePath => {
      const content = fs.readFileSync(path.join(__dirname, '..', filePath), 'utf8');
      assert.ok(content.includes('filter-bar-nowrap'), `${filePath} must use filter-bar-nowrap`);
    });
  });

  test('Rule 11: Resizable & Sortable tables support in CanifaUI', () => {
    assert.strictEqual(typeof global.CanifaUI.initResizableTable, 'function');
    assert.strictEqual(typeof global.CanifaUI.initSortableTable, 'function');
    assert.strictEqual(typeof global.CanifaPrint.downloadPDF, 'function');
  });

  test('Rule 12: create_product.html must have permanent sidebar directly in body', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'FE', 'create_product.html'), 'utf8');
    assert.ok(html.includes('<aside class="sidebar"></aside>'), 'create_product.html must contain <aside class="sidebar"></aside>');
    assert.ok(html.includes('.sidebar {'), 'create_product.html must include .sidebar CSS');
  });

  test('Rule 13: category_list.html detail view supports inline edit and delete when empty', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'FE', 'category_list.html'), 'utf8');
    assert.ok(html.includes('saveCategoryEdits'), 'Must support inline category edit save');
    assert.ok(html.includes('deleteCurrentCategory'), 'Must support deleting empty category');
  });

  test('Rule 14: Direct single-action create button constraint across export, return, receiving', () => {
    const exportHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'internal_export.html'), 'utf8');
    assert.ok(exportHtml.includes('onclick="openCreateExportForm()"'), 'internal_export.html must have direct create button');
    assert.ok(!exportHtml.includes('id="popoverCreateExport"'), 'internal_export.html must not have multi-choice popover');

    const returnHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'return_orders.html'), 'utf8');
    assert.ok(returnHtml.includes('onclick="openSelectReceiveOrderModal()"'), 'return_orders.html must have direct single create button for return from source PN');
    assert.ok(!returnHtml.includes('openCreateStandaloneReturn'), 'return_orders.html must NOT have standalone return');

    const recHtml = fs.readFileSync(path.join(__dirname, '..', 'FE', 'stock_receiving.html'), 'utf8');
    assert.ok(recHtml.includes('onclick="openCreateForm(\'manual\')"'), 'stock_receiving.html must have direct single create button');
  });

  test('Rule 15: V4 SKU status toggle & deletion constraints in CanifaStore', () => {
    const st = global.CanifaStore.getState();

    // Tìm hoặc tạo sản phẩm có tồn kho > 0
    let prodWithStock = st.products.find(p => (Number(p.stock) || 0) > 0);
    assert.ok(prodWithStock, 'Must have at least one product with stock');

    // Chuyển sang inactive khi còn tồn kho phải bị từ chối
    const toggleFail = global.CanifaStore.toggleProductStatus(prodWithStock.sku, 'inactive');
    assert.strictEqual(toggleFail.ok, false);
    assert.ok(toggleFail.error.includes('Không thể chuyển SKU'));

    // canDeleteProduct phải trả về canDelete: false khi có tồn hoặc giao dịch
    const delCheck = global.CanifaStore.canDeleteProduct(prodWithStock.sku);
    assert.strictEqual(delCheck.canDelete, false);

    // Tạo sản phẩm ảo tồn kho = 0 và không có giao dịch
    const testSku = 'TEST-EMPTY-SKU';
    st.products.push({
      id: 'p_test_empty',
      sku: testSku,
      name: 'Sản phẩm thử nghiệm tồn 0',
      stock: 0,
      available: 0,
      defective: 0,
      status: 'active'
    });

    const toggleOk = global.CanifaStore.toggleProductStatus(testSku, 'inactive');
    assert.strictEqual(toggleOk.ok, true);
    assert.strictEqual(toggleOk.status, 'inactive');

    // Kích hoạt lại sang active
    const toggleBack = global.CanifaStore.toggleProductStatus(testSku, 'active');
    assert.strictEqual(toggleBack.ok, true);
    assert.strictEqual(toggleBack.status, 'active');
  });

  test('Rule 16: Product_Units physical items and quality change in CanifaStore', () => {
    const st = global.CanifaStore.getState();
    const prod = st.products.find(p => (Number(p.stock) || 0) >= 2);
    assert.ok(prod, 'Must have product with at least 2 units');

    const units = global.CanifaStore.getProductUnits(prod.sku);
    assert.ok(Array.isArray(units) && units.length > 0, 'Must return physical product units');

    const goodUnit = units.find(u => u.status === 'GOOD');
    assert.ok(goodUnit, 'Must have at least one GOOD unit');

    // Đổi chất lượng sang DEFECTIVE yêu cầu lý do
    const failNoReason = global.CanifaStore.changeUnitStatus(goodUnit.unit_code, 'DEFECTIVE', '');
    assert.strictEqual(failNoReason.ok, false);

    // Đổi chất lượng sang DEFECTIVE kèm lý do thành công và chuyển kệ sang E01
    const oldDef = Number(prod.defective) || 0;
    const okChange = global.CanifaStore.changeUnitStatus(goodUnit.unit_code, 'DEFECTIVE', 'Phát hiện lỗi đường may');
    assert.strictEqual(okChange.ok, true);
    assert.strictEqual(okChange.unit.status, 'DEFECTIVE');
    assert.strictEqual(okChange.unit.current_shelf_id, 'E01');
    assert.strictEqual(prod.defective, oldDef + 1);
  });

  test('Rule 17: product_detail.html matches V4 specification and purged of POS legacy fields', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'FE', 'product_detail.html'), 'utf8');
    assert.ok(html.includes('Thông tin mẫu & SKU chuẩn V4'), 'Must have V4 SKU info card');
    assert.ok(html.includes('Danh sách định danh'), 'Must have physical items table');
    assert.ok(html.includes('modalChangeQuality'), 'Must have modalChangeQuality');
    assert.ok(html.includes('modalToggleStatus'), 'Must have modalToggleStatus');
    assert.ok(html.includes('lblKpiAvailable'), 'Must have KPI available');
    assert.ok(html.includes('lblKpiDefective'), 'Must have KPI defective (E01)');
    assert.ok(!html.includes('Bán hàng'), 'Must not contain POS retail Bán hàng button');
    assert.ok(!html.includes('Khách hàng'), 'Must not contain POS retail Khách hàng');
    assert.ok(!html.includes('Bảng giá'), 'Must not contain Bảng giá');
    assert.ok(!html.includes('Cho phép bán âm'), 'Must not allow negative stock POS field');
  });
});

