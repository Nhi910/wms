# Kế Hoạch Triển Khai Chỉnh Sửa Hệ Thống Canifa WMS (V4 Refinements Plan)

> **Căn cứ tài liệu**: `Requirement/Canifa_quy_trinh_nghiep_vu_cap_nhat_v4_da_chot_cap_nhat.md`
> **Nguyên tắc**: Không sửa các logic đang chạy đúng, chỉ tinh chỉnh chính xác các điểm được yêu cầu, chuẩn hóa UI/UX, đảm bảo 100% tiếng Việt và kiểm thử tự động sau mỗi bước.

---

## I. BẢNG ĐỐI CHIẾU TIẾN ĐỘ: CÁC PHẦN ĐÃ ĐÁP ỨNG & CÁC PHẦN CẦN LÀM TIẾP

| STT | Hạng mục yêu cầu | Trạng thái | Giai đoạn thực hiện |
|---|---|---|---|
| 1 | Sidebar đóng/mở & Icon mũi tên góc phải | **ĐÃ XONG** | Giai đoạn 1 (Nền tảng UI) |
| 2 | UI Responsive & In-card Scrolling, chống vỡ khi zoom | **ĐÃ XONG** | Giai đoạn 1 (Nền tảng UI) |
| 3 | Dropdown luôn thả xuống dưới, tối đa 5 dòng (~185px), cuộn nội bộ | **ĐÃ XONG** | Giai đoạn 2 (Bộ lọc & Dropdown) |
| 4 | Thanh tìm kiếm là dòng đầu tiên của danh sách dropdown (Ảnh 1) | **ĐÃ XONG** | Giai đoạn 2 (Bộ lọc & Dropdown) |
| 5 | Cột Mã ID / Mã định danh luôn là Cột đầu tiên (Cột 1) | **ĐÃ XONG** | Giai đoạn 2 (Cột & Bảng) |
| 6 | Tìm kiếm linh động khớp chuỗi con bất kỳ (CanifaUI.matchKeyword) | **ĐÃ XONG** | Giai đoạn 2 (Tìm kiếm linh hoạt) |
| 7 | Mã chứng từ/SKU có màu xanh gạch chân (.link-doc-ref), click chuyển trang chi tiết | **ĐÃ XONG** | Giai đoạn 2 (Liên kết chứng từ) |
| 8 | Bỏ tab trạng thái trùng lặp, thống nhất bộ lọc trạng thái multi-select | **ĐÃ XONG** | Giai đoạn 2 (Bộ lọc trạng thái) |
| 9 | Xóa sạch mã requirement (UC-..., BR...) và tiếng Anh trong ngoặc | **ĐÃ XONG** | Giai đoạn 2 (Thuần tiếng Việt) |
| 10 | Bỏ note mô tả chuẩn CSDL Canifa WMS ở Card Thông tin SKU (Ảnh 4) | **ĐÃ XONG** | Giai đoạn 2 (Làm sạch UI) |
| 11 | Căn chỉnh button icon và text không bị lệch trên (Ảnh 3) | **CẦN LÀM** | Giai đoạn 3 (Nút & Header) |
| 12 | Đưa các nút thao tác lên thanh Header đầu trang trên chi tiết chứng từ | **CẦN LÀM** | Giai đoạn 3 (Nút & Header) |
| 13 | Bỏ nút "Tạo và duyệt" với Trưởng kho; Ban giám đốc toàn quyền | **CẦN LÀM** | Giai đoạn 3 (Phân quyền & Nút) |
| 14 | Viên thuốc tham chiếu nguồn trên Header (PO nguồn ở PN; PN ở PTH) | **CẦN LÀM** | Giai đoạn 3 (Header chứng từ) |
| 15 | Khắc phục tải PDF bị trang trắng; xuất file & nhập file kèm tải mẫu | **CẦN LÀM** | Giai đoạn 3 (Xuất/Nhập/In PDF) |
| 16 | Tinh chỉnh module Danh mục (Size, Màu gợi ý; bỏ checkbox theo Q1, Q2) | **CẦN LÀM** | Giai đoạn 4 (Danh mục SP) |
| 17 | Tinh chỉnh module Sản phẩm (thao tác nhanh đổi trạng thái, giá vốn, note đỏ) | **CẦN LÀM** | Giai đoạn 4 (Sản phẩm SKU) |
| 18 | Tinh chỉnh Tồn kho (bỏ kiểm kê Q08, bỏ lô, chuẩn hóa tên danh mục, bỏ nhập file) | **CẦN LÀM** | Giai đoạn 5 (Tồn kho) |
| 19 | Tinh chỉnh Đơn mua hàng PO (thiết kế lại card SP, tự sinh mã, link PN liên kết) | **CẦN LÀM** | Giai đoạn 5 (Đơn mua PO) |
| 20 | Tinh chỉnh Nhập kho PN (chặn nhập vượt PO, tách đạt chuẩn A-D và lỗi E01) | **CẦN LÀM** | Giai đoạn 5 (Nhập kho PN) |
| 21 | Tinh chỉnh Trả hàng PTH (sửa nút tạo đơn, phân quyền xác nhận, 1 PTH nhiều PN theo Q5) | **CẦN LÀM** | Giai đoạn 5 (Trả hàng PTH) |
| 22 | Tinh chỉnh Xuất kho nội bộ PX (tháng/năm tùy ý, 3 bộ phận nhận hàng, mã tự sinh) | **CẦN LÀM** | Giai đoạn 5 (Xuất kho PX) |
| 23 | Tinh chỉnh Báo cáo (so sánh theo Quý, 4 thẻ KPI nhanh, bỏ 2 biểu đồ theo Q4) | **CẦN LÀM** | Giai đoạn 6 (Báo cáo) |
| 24 | Tinh chỉnh Cấu hình (bổ sung tab Bộ phận nhận hàng, tiền tệ VND, bỏ card thuế riêng) | **CẦN LÀM** | Giai đoạn 6 (Cấu hình) |
| 25 | Bỏ module Tổng quan riêng, chuyển mặc định vào Tổng quan báo cáo | **CẦN LÀM** | Giai đoạn 6 (Điều hướng) |

---

## II. CHI TIẾT CÁC GIAI ĐOẠN TRIỂN KHAI

### GIAI ĐOẠN 3: Chuẩn hóa Nút thao tác, Phân quyền, Header Chứng từ, Xuất/Nhập file & In/PDF
- **Mục tiêu**: Hoàn thiện toàn diện phần tương tác nút, Header chứng từ chuẩn hóa, in ấn/PDF không lỗi và luồng Xuất/Nhập file trên tất cả module.
- **Nội dung công việc**:
  1. `FE/shared_store.js`:
     - Căn chỉnh CSS class `.btn-action-base`, `.btn-danger`, `.btn-primary-main`: dùng `display: inline-flex; align-items: center; justify-content: center; gap: 6px;` để icon và text nằm chính giữa dọc, không lệch trên (sửa triệt để lỗi Ảnh 3).
     - Bổ sung helper `CanifaUI.exportTableToCSV(tableOrData, filename)` xuất trực tiếp toàn bộ dữ liệu ra file Excel/CSV.
     - Bổ sung modal chuẩn `CanifaUI.openImportModal(moduleKey, sampleUrl, onValidate)` có nút "Tải file mẫu" (.csv) và kiểm tra lỗi từng dòng.
     - Sửa CSS in ấn `@media print` và hàm xuất PDF để không bao giờ bị trang trắng.
  2. Phân quyền và Nút thao tác Header:
     - Trên `purchase_orders.html`, `stock_receiving.html`, `return_orders.html`, `internal_export.html`:
       - Đưa các nút Duyệt, Từ chối, Xác nhận, Hủy, In, Tải PDF lên thanh Header đầu trang ngang hàng với mã phiếu.
       - Kiểm tra vai trò: Nếu người đăng nhập là `warehouse_manager` (Trưởng kho), ẩn nút "Tạo và duyệt", chỉ hiện nút "Lưu đơn" / "Tạo đơn".
       - Đảm bảo vai trò `director` (Ban giám đốc) có quyền xác nhận thực hiện trên tất cả các chứng từ; hiển thị duy nhất 1 toast thông báo nếu có lỗi phân quyền.
  3. Header viên thuốc tham chiếu:
     - `stock_receiving.html`: Thêm viên thuốc `PO nguồn: [Mã PO]` cạnh mã PN trên Header; bỏ card/ô tham chiếu riêng và bỏ note thừa.
     - `return_orders.html`: Thêm viên thuốc `Phiếu nhập: [Mã PN]` cạnh mã PTH trên Header; bỏ card `Hoàn trả từ đơn nhập`.
- **Kiểm thử**: `tests/test_phase3_buttons_header_import_export.js`.

---

### GIAI ĐOẠN 4: Tinh chỉnh Chi tiết Module Sản phẩm & Danh mục
- **Mục tiêu**: Chuẩn hóa module Danh mục và Sản phẩm theo đúng các lựa chọn đã chốt (Q1-A, Q2-A, Q3-A).
- **Nội dung công việc**:
  1. `FE/category_list.html`:
     - Bỏ các bộ lọc dư thừa: Kênh quản lý, Loại danh mục.
     - Bỏ cột checkbox chọn nhiều trên bảng danh mục (theo Q2-A).
     - Form Thêm danh mục: Chỉ giữ Tên danh mục, Mô tả; Bổ sung cấu hình danh sách Size gợi ý và Mã màu gợi ý theo Q1-A; ĐVT mặc định `Cái`.
  2. `FE/products_list.html`:
     - Bổ sung thanh thao tác nhanh khi tích chọn checkbox đầu dòng: "Chuyển trạng thái" (Sử dụng / Không sử dụng).
     - Bỏ bộ lọc: Tag, Loại sản phẩm. Giữ bộ lọc Danh mục đồng nhất với CSDL.
     - Đảm bảo 1 SKU là duy nhất trên hệ thống; NCC được chọn khi lập PO theo Q3-A.
  3. `FE/create_product.html` & `FE/product_detail.html`:
     - Thêm ô nhập Đơn giá vốn tham chiếu; ĐVT mặc định `Cái`.
     - Bỏ card "Quy tắc vòng đời V4" (Ảnh 5), thay bằng toast thông báo lỗi chi tiết khi vi phạm điều kiện chuyển trạng thái (kèm số lượng tồn và việc cần làm); Thêm dòng note đỏ cảnh báo dưới heading: *"Sản phẩm đã phát sinh giao dịch không được phép xóa vật lý"*.
     - Đổi tên "Danh sách định danh vật lý" thành "Danh sách định danh"; đổi tên cột "Phiếu nhập nguồn" thành "Phiếu nhập" (có link `.link-doc-ref`).
- **Kiểm thử**: `tests/test_phase4_products_and_categories.js`.

---

### GIAI ĐOẠN 5: Tinh chỉnh Nghiệp vụ Chứng từ & Dữ liệu (PO, PN, PTH, PX, Tồn kho)
- **Mục tiêu**: Chuẩn hóa chính xác các luồng chứng từ theo Quy trình Canifa WMS V4.
- **Nội dung công việc**:
  1. `FE/inventory_list.html` (Tồn kho):
     - Bỏ cột checkbox chọn nhiều; Bỏ Kiểm kê kho & Điều chỉnh tồn (Q08); Bỏ cột quản lý Lô; Cấm nhập file.
     - Cột "Nhóm hàng" đổi tên thành "Danh mục"; Bỏ cột hàng chờ duyệt, cách ly; thể hiện Hàng đạt chuẩn (Khu A-D) và Hàng lỗi (Khu E01).
     - Lọc trạng thái "Còn hàng": nhãn gọn gàng "Còn hàng" (bỏ hiển thị dải số `0.001 - không giới hạn`).
  2. `FE/purchase_orders.html` (Đơn mua PO):
     - Đổi trạng thái `draft` -> `Chờ duyệt`. Chi nhánh hiển thị "Kho Canifa Hà Đông". Mã đơn tự sinh (bỏ ô nhập).
     - Thiết kế lại Card Sản phẩm tạo đơn hàng: 1 dòng gồm thanh tìm kiếm + bộ lọc danh mục + nút "Thêm nhanh sản phẩm" (bấm mở popup tạo nhanh SKU). Thanh tìm kiếm click vào mở dropdown danh sách chọn nhiều sản phẩm có nút "Lưu vào đơn".
     - Sửa logic: Khi PO có tiến độ >0%, tab "Theo dõi nhập kho" phải hiển thị các PN liên kết.
  3. `FE/stock_receiving.html` (Nhập kho PN):
     - Danh sách PN: giữ duy nhất 1 cột trạng thái.
     - Form tạo PN: Bỏ giảm giá, chi phí nhập, giảm trừ thuế, ngày hóa đơn, mã tham chiếu, mã tự sinh.
     - Chặn tuyệt đối số lượng nhập không được vượt quá số lượng còn lại của PO nguồn (báo lỗi cụ thể).
     - Xác nhận nhập kho: Tách rõ dòng nhập Đạt chuẩn (xếp Kệ A-D) và dòng nhập Lỗi (xếp Kệ E01).
  4. `FE/return_orders.html` (Trả hàng PTH):
     - Sửa nút "Tạo đơn trả hàng" mở màn hình tạo đơn. Bỏ chọn lô hàng, chiết khấu, chi phí hoàn tiền.
     - Hỗ trợ 1 PTH chọn nhiều PN nguồn cùng NCC theo Q5-A.
     - Cả Trưởng kho và Ban giám đốc đều có quyền xác nhận trả hàng.
  5. `FE/internal_export.html` (Xuất kho PX):
     - Bộ lọc thời gian hỗ trợ chọn bất kỳ tháng/năm nào.
     - Bỏ trường và bộ lọc "Loại xuất kho", bỏ bộ lọc "Chi nhánh xuất".
     - Đổi tên "Bộ phận nhận hàng" (chọn 1 trong 3: Kinh doanh, Marketing, QC).
     - Form tạo PX: Bỏ "thêm nhanh SP mới" (chỉ xuất hàng đã có trong kho), bỏ chi phí vận chuyển, mã PX tự sinh.
- **Kiểm thử**: `tests/test_phase5_wms_documents_flow.js`.

---

### GIAI ĐOẠN 6: Tinh chỉnh Báo cáo, Cấu hình & Tối ưu Điều hướng
- **Mục tiêu**: Hoàn thiện báo cáo quản trị, cấu hình doanh nghiệp và điều hướng tổng quan.
- **Nội dung công việc**:
  1. `FE/reports.html` (Báo cáo & Sổ kho):
     - Bỏ nút "Chỉnh sửa / Làm mới".
     - So sánh kỳ trước định nghĩa theo Quý (Quý 1, 2, 3, 4 - mỗi quý 3 tháng, hiển thị rõ khoảng thời gian).
     - Báo cáo tồn kho: Thêm 4 thẻ KPI nhanh (Tổng hàng, Còn hàng, Cần bổ sung ≤ 5, Hết hàng) click vào tự động lọc danh sách; Bỏ ô so sánh kỳ trước; Lược bỏ 2 biểu đồ Cơ cấu nhóm hàng & Top 6 mã theo Q4-A.
     - Báo cáo X-N-T: Thêm các thẻ thông tin nhanh trên bộ lọc; đổi tên nhóm hàng thành "Danh mục sản phẩm".
     - Sổ kho: Đổi tên thành "Sổ kho"; Cập nhật bộ lọc "Tất cả hoạt động" theo đúng các chứng từ V4.
  2. `FE/settings.html` (Cấu hình):
     - Bỏ card thuế riêng, đưa ô thuế 10% vào card "Thông tin doanh nghiệp" kèm ghi chú rõ ràng; Thêm ô tiền tệ (VND); Bỏ tiêu chuẩn định dạng.
     - Bổ sung tab "Bộ phận nhận hàng" (Kinh doanh, Marketing, QC) có bảng hiển thị và modal thêm/sửa/xóa danh mục bộ phận.
  3. Module Tổng quan:
     - Bỏ module `overview.html` riêng; mặc định sau khi đăng nhập chuyển thẳng vào màn hình "Tổng quan báo cáo" (`reports.html`).
- **Kiểm thử**: `tests/test_phase6_reports_and_settings.js`.

---

