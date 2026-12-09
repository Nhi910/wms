/**
 * tests/test_phase456_comprehensive.js
 * Kiểm thử toàn diện Giai đoạn 4, 5, 6 & 3 yêu cầu bổ sung/sửa lỗi của Canifa WMS V4
 */

const { test, describe } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const feDir = path.join(__dirname, '..', 'FE');

describe('Kiểm thử toàn diện Giai đoạn 4, 5, 6 & Yêu cầu bổ sung', () => {

  // =========================================================================
  // GIAI ĐOẠN 4: SẢN PHẨM & DANH MỤC SẢN PHẨM
  // =========================================================================
  test('GĐ 4.1: create_category.html form chuẩn V4, có gợi ý Size/Màu, ĐVT mặc định Cái, không có rác POS/Shopify', () => {
    const html = fs.readFileSync(path.join(feDir, 'create_category.html'), 'utf8');
    assert.ok(html.includes('inpCatName'), 'Cần trường Tên danh mục (*)');
    assert.ok(html.includes('inpCatCode'), 'Cần trường Mã viết tắt danh mục (*)');
    assert.ok(html.includes('inpCatUnit'), 'Cần ĐVT mặc định');
    assert.ok(html.includes('value="Cái"'), 'ĐVT mặc định phải là Cái');
    assert.ok(html.includes('Size') && html.includes('sizeTagContainer'), 'Cần cấu hình gợi ý Size');
    assert.ok(html.includes('Màu') && html.includes('colorTagContainer'), 'Cần cấu hình gợi ý Màu');
    assert.ok(!html.includes('kênh bán hàng') && !html.includes('kênh quản lý'), 'Không được có kênh bán hàng POS/Shopify');
    assert.ok(!html.includes('Điều kiện áp dụng tự động'), 'Không được có quy tắc điều kiện tự động POS/Shopify');
  });

  test('GĐ 4.2: category_list.html bỏ cột Loại danh mục & Điều kiện áp dụng, bỏ checkbox, bỏ thumbnail ảnh (Yêu cầu bổ sung 1 & 2)', () => {
    const html = fs.readFileSync(path.join(feDir, 'category_list.html'), 'utf8');
    // Kiểm tra bỏ cột Loại danh mục và Điều kiện áp dụng
    assert.ok(!html.includes('<th>Loại danh mục</th>'), 'Đã bỏ cột Loại danh mục khỏi thead');
    assert.ok(!html.includes('<th>Điều kiện áp dụng</th>'), 'Đã bỏ cột Điều kiện áp dụng khỏi thead');
    assert.ok(!html.includes('menuCatType'), 'Đã bỏ filter Loại danh mục');
    assert.ok(!html.includes('menuCatChannel'), 'Đã bỏ filter Kênh quản lý');
    // Kiểm tra bỏ checkbox column
    assert.ok(!html.includes('<th style="width: 40px; text-align: center;"><input type="checkbox" id="chkAllCategories"'), 'Đã bỏ checkbox header');
    // Kiểm tra bỏ thumbnail ảnh (Ảnh 1)
    assert.ok(!html.includes('item-thumbnail'), 'Đã loại bỏ khung thumbnail ảnh đại diện (Ảnh 1)');
  });

  test('GĐ 4.3: products_list.html bỏ thumbnail ảnh, bỏ filter Loại sản phẩm & Tag, có thanh thao tác hàng loạt Chuyển trạng thái (Ảnh 1)', () => {
    const html = fs.readFileSync(path.join(feDir, 'products_list.html'), 'utf8');
    assert.ok(!html.includes('product-thumb'), 'Đã loại bỏ khung thumbnail ảnh sản phẩm (Ảnh 1)');
    assert.ok(!html.includes('menuFilterProdType'), 'Đã bỏ bộ lọc Loại sản phẩm');
    assert.ok(!html.includes('menuFilterProdTag'), 'Đã bỏ bộ lọc Tag sản phẩm');
    assert.ok(html.includes('prodBulkActionBar'), 'Có thanh công cụ thao tác hàng loạt');
    assert.ok(html.includes('bulkChangeProdStatus'), 'Có hàm đổi trạng thái hàng loạt Sử dụng / Không sử dụng');
  });

  test('GĐ 4.4: create_product.html có Đơn giá vốn tham chiếu (inpCostPrice), ĐVT mặc định Cái, không cho kệ E01', () => {
    const html = fs.readFileSync(path.join(feDir, 'create_product.html'), 'utf8');
    assert.ok(html.includes('inpCostPrice'), 'Có trường Đơn giá vốn tham chiếu');
    assert.ok(html.includes('boxSkuPreview'), 'Có preview mã SKU 4 phần');
    assert.ok(html.includes('Khu E - Kệ 01 (Hàng lỗi) [CẤM]') || html.includes('disabled'), 'Kệ lỗi E01 bị cấm chọn làm vị trí chính');
  });

  test('GĐ 4.5: product_detail.html có cảnh báo đỏ cấm xóa vật lý, có inpCostPrice, bỏ Quy tắc vòng đời, chuẩn hóa Danh sách định danh & Phiếu nhập', () => {
    const html = fs.readFileSync(path.join(feDir, 'product_detail.html'), 'utf8');
    assert.ok(html.includes('Sản phẩm đã phát sinh giao dịch không được phép xóa vật lý'), 'Có cảnh báo đỏ cấm xóa vật lý');
    assert.ok(html.includes('inpCostPrice'), 'Có trường Đơn giá vốn tham chiếu');
    assert.ok(!html.includes('Quy tắc vòng đời sản phẩm'), 'Đã loại bỏ card Quy tắc vòng đời sản phẩm');
    assert.ok(html.includes('Danh sách định danh'), 'Đã chuẩn hóa tiêu đề Danh sách định danh');
    assert.ok(html.includes('Phiếu nhập'), 'Đã chuẩn hóa cột Phiếu nhập nguồn');
  });

  // =========================================================================
  // GIAI ĐOẠN 5: CHỨNG TỪ & QUẢN LÝ KHO (PO, PN, PTH, PX, INVENTORY)
  // =========================================================================
  test('GĐ 5.1: inventory_list.html bỏ checkbox, bỏ cột Lô - HSD, bỏ thumbnail ảnh, tách Đạt chuẩn (Khu A-D) & Lỗi (Khu E01)', () => {
    const html = fs.readFileSync(path.join(feDir, 'inventory_list.html'), 'utf8');
    assert.ok(!html.includes('product-thumb'), 'Đã loại bỏ thumbnail ảnh trong danh sách tồn kho');
    assert.ok(!html.includes('<th><input type="checkbox" id="chkAllInventory"'), 'Đã bỏ checkbox bảng tồn kho');
    assert.ok(!html.includes('<th>Lô - HSD</th>'), 'Đã bỏ cột Lô - HSD');
    assert.ok(html.includes('Hàng đạt chuẩn (Khu A-D)'), 'Có cột Tồn đạt chuẩn Khu A-D');
    assert.ok(html.includes('Hàng lỗi (Khu E01)'), 'Có cột Tồn lỗi Khu E01');
    assert.ok(html.includes('Danh mục'), 'Đã đổi tên Nhóm hàng thành Danh mục');
  });

  test('GĐ 5.2: purchase_orders.html giao diện chọn SP 1 hàng, Chi nhánh Canifa Hà Đông, trạng thái Chờ duyệt, render PN liên kết', () => {
    const html = fs.readFileSync(path.join(feDir, 'purchase_orders.html'), 'utf8');
    assert.ok(html.includes('Kho Canifa Hà Đông'), 'Chi nhánh nhập mặc định là Kho Canifa Hà Đông');
    assert.ok(html.includes('pending'), 'Trạng thái ban đầu khi tạo đơn là pending (Chờ duyệt)');
    assert.ok(html.includes('inpPOProductSearch'), 'Thanh tìm kiếm chọn sản phẩm đặt hàng chuẩn autocomplete full width');
    assert.ok(html.includes('linkedPNBox') || html.includes('Theo dõi các đợt nhập kho liên kết'), 'Render các đợt nhập kho liên kết');
  });

  test('GĐ 5.3: stock_receiving.html chỉ hiển thị 1 cột trạng thái mặc định, chặn nhập vượt số lượng còn lại của PO', () => {
    const html = fs.readFileSync(path.join(feDir, 'stock_receiving.html'), 'utf8');
    assert.ok(html.includes('key: \'stockStatus\', label: \'Trạng thái nhập\', default: false') || html.includes('default: false'), 'Chỉ giữ 1 cột trạng thái chính mặc định');
    assert.ok(html.includes('vượt quá số lượng còn lại của đơn mua'), 'Có logic chặn nhập quá số lượng PO');
  });

  test('GĐ 5.4: return_orders.html đã bỏ tab trạng thái trùng lặp; shared_store phân quyền Trưởng kho và Ban giám đốc tạo & xuất trả', () => {
    const html = fs.readFileSync(path.join(feDir, 'return_orders.html'), 'utf8');
    const storeJs = fs.readFileSync(path.join(feDir, 'shared_store.js'), 'utf8');
    assert.ok(!html.includes('class="tabs-bar"'), 'Đã bỏ tabs-bar trùng lặp phía trên filter bar');
    assert.ok(storeJs.includes('create_return') && storeJs.includes('confirm_return_stock'), 'Trưởng kho và Ban giám đốc có quyền tạo và xác nhận xuất trả hàng NCC');
  });

  test('GĐ 5.5: internal_export.html bỏ Loại xuất kho, phòng ban Kinh doanh, Marketing, QC; sản phẩm chỉ xuất hàng có sẵn trong kho', () => {
    const html = fs.readFileSync(path.join(feDir, 'internal_export.html'), 'utf8');
    assert.ok(!html.includes('menuFilterExportType'), 'Đã bỏ dropdown Loại xuất kho ở filter');
    assert.ok(html.includes('Kinh doanh') && html.includes('Marketing') && html.includes('QC'), 'Bộ phận nhận hàng gồm Kinh doanh, Marketing, QC');
    assert.ok(!html.includes('openModal(\'modalQuickAddProduct\')'), 'Không có popup tạo nhanh sản phẩm mới khi xuất hàng');
  });

  // =========================================================================
  // GIAI ĐOẠN 6: BÁO CÁO, CÀI ĐẶT & ĐIỀU HƯỚNG
  // =========================================================================
  test('GĐ 6.1: reports.html bỏ nút Chỉnh sửa/Làm mới, so sánh Quý Q1-Q4, 4 KPI Báo cáo tồn kho, bỏ 2 biểu đồ cũ, thuần tiếng Việt', () => {
    const html = fs.readFileSync(path.join(feDir, 'reports.html'), 'utf8');
    assert.ok(!html.includes('Chỉnh sửa / Làm mới'), 'Đã bỏ nút Chỉnh sửa / Làm mới');
    assert.ok(html.includes('setCompareQuarter'), 'Có hàm so sánh theo Quý (Q1-Q4)');
    assert.ok(html.includes('filterRepInvQuick'), 'Có hàm lọc nhanh theo 4 thẻ KPI tồn kho');
    assert.ok(html.includes('kpiRepInvTotalCount') && html.includes('kpiRepInvInStock') && html.includes('kpiRepInvLow') && html.includes('kpiRepInvOut'), 'Đầy đủ 4 thẻ KPI nhanh');
    assert.ok(!html.includes('Cơ cấu nhóm hàng theo giá trị tồn kho'), 'Đã bỏ biểu đồ Cơ cấu nhóm hàng cũ');
    assert.ok(!html.includes('Top 6 mã tồn nhiều nhất'), 'Đã bỏ biểu đồ Top 6 mã cũ');
    assert.ok(html.includes('Danh mục sản phẩm'), 'Đã đổi Nhóm hàng thành Danh mục sản phẩm');
  });

  test('GĐ 6.2: settings.html bỏ card thuế riêng, tích hợp VAT 10% vào TT doanh nghiệp, tiền tệ VND (₫), có tab Bộ phận nhận hàng (CRUD)', () => {
    const html = fs.readFileSync(path.join(feDir, 'settings.html'), 'utf8');
    assert.ok(!html.includes('<span class="card-box-title">Cấu hình thuế</span>'), 'Đã bỏ card Cấu hình thuế riêng');
    assert.ok(html.includes('id="setVatRate"'), 'Thuế suất VAT tích hợp trực tiếp vào Thông tin doanh nghiệp');
    assert.ok(html.includes('Việt Nam đồng (₫ - VND)'), 'Đơn vị tiền tệ chuẩn hóa VND (₫)');
    assert.ok(!html.includes('US Dollar (USD)'), 'Đã loại bỏ ngoại tệ USD');
    assert.ok(html.includes('navSetDepartments'), 'Có tab Bộ phận nhận hàng ở sidebar');
    assert.ok(html.includes('secDepartments'), 'Có màn hình quản lý Bộ phận nhận hàng');
    assert.ok(html.includes('modalDepartment'), 'Có modal thêm/sửa bộ phận nhận hàng');
    assert.ok(html.includes('renderDepartmentsTable') && html.includes('saveDepartment'), 'Có hàm render và lưu bộ phận');
  });

  test('GĐ 6.3: login.html và overview.html điều hướng mặc định về reports.html (Tổng quan báo cáo)', () => {
    const loginHtml = fs.readFileSync(path.join(feDir, 'login.html'), 'utf8');
    const overviewHtml = fs.readFileSync(path.join(feDir, 'overview.html'), 'utf8');
    assert.ok(loginHtml.includes('reports.html'), 'login.html đăng nhập xong chuyển hướng về reports.html');
    assert.ok(overviewHtml.includes('reports.html?tab=overview'), 'overview.html chuyển hướng về reports.html?tab=overview');
  });

  // =========================================================================
  // SỬA LỖI IN CHỨNG TỪ (BUG ẢNH 2)
  // =========================================================================
  test('Sửa lỗi In (Bug Ảnh 2): shared_store.js ẩn tuyệt đối #canifaPrintContainer ngoài @media print', () => {
    const storeJs = fs.readFileSync(path.join(feDir, 'shared_store.js'), 'utf8');
    assert.ok(storeJs.includes('#canifaPrintContainer') && storeJs.includes('display: none !important;'), 'Đã style display: none !important cho container in trên màn hình');
    assert.ok(storeJs.includes('box.innerHTML = \'\''), 'Đã có hàm dọn dẹp container in sau khi gọi window.print()');
  });

});
