# Canifa WMS V4 Frontend Complete Refinement Implementation Plan (Chuẩn hóa 100% Quy trình V4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hoàn thiện và chuẩn hóa 100% giao diện Frontend Canifa WMS theo đúng tài liệu quy trình nghiệp vụ V4 đã chốt (`Canifa_quy_trinh_nghiep_vu_cap_nhat_v4_da_chot_cap_nhat.md`) và CSDL 19 bảng (`Thiet_ke_CSDL_Quan_ly_Kho_hoan_thien.docx`), loại bỏ toàn bộ tàn dư ngoài phạm vi (thanh toán/hoàn tiền, lệnh sản xuất, cửa hàng/chi nhánh, tag, nhân viên kho).

**Architecture:** Nâng cấp hệ thống Frontend `FE/` (Sapo WMS UI) và `FE/shared_store.js` đồng bộ với `BE/`, chuẩn hóa bộ máy trạng thái (State Machine) đúng 100% theo Mục 6 tài liệu V4, cải tạo form thêm SKU theo đúng CSDL & Ảnh 1, tích hợp In ấn 1 trang A4 compact + Tải PDF, cuộn nội bộ trong Card, sort và kéo dãn cột bảng dữ liệu.

**Tech Stack:** HTML5, CSS3, JavaScript (ES6+), html2pdf.js, Node.js v24 (`node:test` regression testing).

---

## BẢNG TRA CỨU TRẠNG THÁI CHUẨN QUY TRÌNH V4 (MỤC 6)

| Đối tượng | Trạng thái chuẩn V4 tiếng Việt | Mã hệ thống / CSDL | Ghi chú quy trình |
| :--- | :--- | :--- | :--- |
| **Sản phẩm (SKU)** | **Sử dụng**<br>**Không sử dụng** | `active`<br>`inactive` | - Mặc định khi tạo: **Sử dụng**.<br>- Chỉ chuyển sang **Không sử dụng** khi tổng ID trong kho $= 0$ và không còn PO/PN/PX/PTH nào đang chờ xử lý.<br>*(Tuyệt đối không dùng "Đang kinh doanh / Ngừng kinh doanh")* |
| **ID sản phẩm vật lý** | **Đạt chuẩn**<br>**Lỗi**<br>**Đã xuất**<br>**Đã hoàn trả** | `GOOD`<br>`DEFECTIVE`<br>`ISSUED`<br>`RETURNED` | - **Đạt chuẩn**: Lưu khu A–D, tính vào tồn khả dụng.<br>- **Lỗi**: Lưu Kệ E01, KHÔNG thuộc tồn khả dụng, chờ xuất trả NCC.<br>- **Đã xuất**: Đã bàn giao nội bộ cho KD/MKT/QC.<br>- **Đã hoàn trả**: Đã xuất trả lại cho NCC.<br>*(Không có trạng thái Đã hủy hay Tiêu hủy)* |
| **Đơn mua hàng (PO)** | **Chờ duyệt**<br>**Đã duyệt**<br>**Nhận một phần**<br>**Hoàn thành**<br>**Từ chối**<br>**Đã hủy**<br>**Đã đóng** | `pending`<br>`approved`<br>`partial`<br>`completed`<br>`rejected`<br>`cancelled`<br>`closed` | - **Chờ duyệt**: Lập xong chờ Kế toán/Giám đốc duyệt.<br>- **Đã duyệt**: Đã duyệt toàn phần, chờ tạo PN.<br>- **Nhận một phần**: Đã có ít nhất 1 PN xác nhận nhưng chưa đủ lượng đặt.<br>- **Hoàn thành**: Tất cả SKU trong PO đã nhận đủ lượng (kể cả hàng lỗi).<br>- **Từ chối**: Bị Kế toán/Giám đốc từ chối (bắt buộc lý do).<br>- **Đã hủy**: Hủy khi đã duyệt nhưng chưa có PN nào xác nhận.<br>- **Đã đóng**: Đóng PO Nhận một phần khi NCC không giao tiếp. |
| **Phiếu nhập kho (PN)** | **Chờ duyệt**<br>**Đã duyệt**<br>**Từ chối**<br>**Đã nhập**<br>**Đã hủy** | `pending`<br>`approved`<br>`rejected`<br>`completed`<br>`cancelled` | - **Chờ duyệt**: Mới tạo, hàng ở khu tiếp nhận tạm, chưa có ID.<br>- **Đã duyệt**: Đã duyệt toàn bộ, chờ kiểm đếm xác nhận.<br>- **Từ chối**: Bị từ chối (hàng giữ ở khu tiếp nhận tạm ngoài hệ thống).<br>- **Đã nhập**: Trưởng kho xác nhận thực tế $\rightarrow$ sinh ID, tăng tồn.<br>- **Đã hủy**: Kế toán/Giám đốc hủy sau duyệt trước xác nhận. |
| **Phiếu xuất kho (PX)** | **Chờ duyệt**<br>**Đã duyệt**<br>**Đã xuất**<br>**Từ chối**<br>**Đã hủy** | `pending`<br>`approved`<br>`completed`<br>`rejected`<br>`cancelled` | - Xuất nội bộ cho 3 bộ phận: **Kinh doanh**, **Marketing**, **QC**.<br>- **Đã xuất**: Trưởng kho xác nhận bàn giao $\rightarrow$ ID chuyển Đã xuất, trừ tồn.<br>*(Tuyệt đối không có Lệnh sản xuất hay cấp phát xưởng)* |
| **Phiếu trả hàng (PTH)** | **Chờ duyệt**<br>**Đã duyệt**<br>**Đã trả hàng**<br>**Từ chối**<br>**Đã hủy** | `pending`<br>`approved`<br>`completed`<br>`rejected`<br>`cancelled` | - Trả hàng lỗi từ Kệ E01 về cho NCC gốc theo PN nguồn.<br>- **Đã trả hàng**: Trưởng kho xác nhận xuất trả $\rightarrow$ ID chuyển Đã hoàn trả, trừ tồn lỗi E01.<br>*(Tuyệt đối không có trạng thái Hoàn tiền vì tài chính ngoài phạm vi)* |

---

## Global Constraints
1. **Phạm vi nghiêm ngặt**:
   - Chỉ có 3 vai trò: `warehouse_manager` (Trưởng kho), `accountant` (Kế toán), `director` (Ban giám đốc). Tuyệt đối không còn vai trò hoặc chữ "Nhân viên kho" (`warehouse_staff`).
   - Cắt bỏ hoàn toàn mọi tàn dư ngoài phạm vi: Thanh toán / Hoàn tiền công nợ NCC, Lệnh sản xuất (LSX/BOM), Cửa hàng / Chi nhánh, Tag phân loại bán lẻ, Tiêu hủy hàng tồn.
2. **Quy tắc CSDL SKU & Sản phẩm**:
   - SKU gồm 4 phần: `{Mã danh mục}-{Mã mẫu 4 số}-{Mã màu 2 chữ}-{Size}` (VD: `AO-0001-DE-M`).
   - Trạng thái SKU: **Sử dụng** (`active`) hoặc **Không sử dụng** (`inactive`).
   - Kệ chính: Thuộc Khu A–D (A01–A06, B01–B05, C01–C04, D01–D05), cấm chọn E01.
   - Khi tạo mới SKU: Tồn khả dụng $= 0$, hàng lỗi $= 0$, chưa sinh ID vật lý, giá vốn hình thành từ giao dịch kho (không nhập tay giá vốn, tồn kho hay giá bán).
3. **Mẫu in chứng từ**:
   - Tất cả chứng từ $\le 10$ dòng chi tiết phải vừa khít trong **1 trang A4 duy nhất**, không rớt chữ ký sang trang 2.
   - Có cả 2 nút: **In chứng từ (A4)** (mở dialog in hệ thống) và **Tải PDF** (tải trực tiếp file `.pdf`).

---

### Task 1: Chuẩn hóa toàn bộ trạng thái trong `shared_store.js` và các file HTML

**Files:**
- Modify: `FE/shared_store.js`
- Modify: `FE/products_list.html`
- Modify: `FE/purchase_orders.html`
- Modify: `FE/stock_receiving.html`
- Modify: `FE/internal_export.html`
- Modify: `FE/return_orders.html`

- [ ] **Step 1: Cập nhật Trạng thái SKU trong `shared_store.js` & `products_list.html`**
  - Trạng thái SKU: **Sử dụng** (`active`) và **Không sử dụng** (`inactive`).
  - Hiển thị cột Trạng thái trên `products_list.html` với badge:
    - `active`: `<span class="badge-pill badge-completed">Sử dụng</span>`
    - `inactive`: `<span class="badge-pill badge-cancelled">Không sử dụng</span>`
  - Thêm bộ lọc Trạng thái: "Tất cả", "Sử dụng", "Không sử dụng".

- [ ] **Step 2: Chuẩn hóa Trạng thái PO trong `purchase_orders.html`**
  - Đảm bảo hiển thị đúng 7 trạng thái V4: `Chờ duyệt`, `Đã duyệt`, `Nhận một phần`, `Hoàn thành`, `Từ chối`, `Đã hủy`, `Đã đóng`.
  - Loại bỏ các trạng thái cũ ngoài quy trình (như "Đang giao dịch", "Chờ nhập",...).

- [ ] **Step 3: Chuẩn hóa Trạng thái PN trong `stock_receiving.html`**
  - Đảm bảo hiển thị đúng 5 trạng thái V4: `Chờ duyệt`, `Đã duyệt`, `Từ chối`, `Đã nhập`, `Đã hủy`.
  - Xóa bỏ hoàn toàn các trường/hành động "Xác nhận thanh toán" hay "Chờ thanh toán" vì thanh toán ngoài phạm vi hệ thống.

- [ ] **Step 4: Chuẩn hóa Trạng thái PX trong `internal_export.html`**
  - Đảm bảo hiển thị đúng 5 trạng thái V4: `Chờ duyệt`, `Đã duyệt`, `Đã xuất`, `Từ chối`, `Đã hủy`.
  - Xóa bỏ hoàn toàn "Cấp phát sản xuất", "Mã LSX", "Nạp định mức BOM". Chỉ xuất cho 3 bộ phận: **Kinh doanh**, **Marketing**, **QC**.

- [ ] **Step 5: Chuẩn hóa Trạng thái PTH trong `return_orders.html`**
  - Đảm bảo hiển thị đúng 5 trạng thái V4: `Chờ duyệt`, `Đã duyệt`, `Đã trả hàng`, `Từ chối`, `Đã hủy`.
  - Xóa bỏ hoàn toàn các trường/modal "Xác nhận hoàn tiền", "Hình thức hoàn tiền", "Số tiền nhận hoàn" (nghiệp vụ tài chính công nợ ngoài phạm vi hệ thống kho).

---

### Task 2: Loại bỏ triệt để vai trò "Nhân viên kho" (Chỉ giữ 3 vai trò V4)

**Files:**
- Modify: `FE/shared_store.js`
- Modify: `FE/stock_receiving.html`
- Modify: `FE/internal_export.html`
- Modify: `FE/return_orders.html`
- Modify: `FE/overview.html`

- [ ] **Step 1: Xóa bỏ `warehouse_staff` trong `FE/shared_store.js`**
  - Đảm bảo `ROLE_INFO` chỉ có 3 vai trò: `warehouse_manager` (Trưởng kho), `accountant` (Kế toán), `director` (Ban giám đốc).
  - Cập nhật mock staff: đổi tài khoản Phạm Phong sang vai trò `warehouse_manager` (Trưởng kho).
  - Thay thế toàn bộ nhãn hiển thị `(Nhân viên kho)` trong lịch sử mẫu, thông báo, và chữ ký thành `(Trưởng kho)` hoặc `(Thủ kho)`.

---

### Task 3: Tái cấu trúc form Thêm sản phẩm (`create_product.html`) chuẩn CSDL & Ảnh 1

**Files:**
- Modify: `FE/create_product.html`

- [ ] **Step 1: Thiết kế lại form "Thông tin SKU" chính xác theo Ảnh 1**
  - Tên sản phẩm/mẫu * (input text)
  - Danh mục * (select: Áo (AO), Quần (QU), Váy đầm (VD), Phụ kiện (PK))
  - Mã mẫu * (input text 4 chữ số, VD: 0001) | Màu * (select: DE — Đen, TR — Trắng, XA — Xanh, DO — Đỏ, VA — Vàng, HO — Hồng, XM — Xám, NA — Nâu)
  - Size * (select: S, M, L, XL, XXL, FREE) | Đơn vị tính (Cái)
  - Khối preview SKU tự động:
    ```html
    <div style="color: #10b981; font-weight: 700; font-size: 16px; margin: 4px 0;" id="txtSkuPreview">AO-0001-DE-M</div>
    <div style="font-size: 12px; color: #6b7280;">Danh mục – Mã mẫu – Mã màu – Size</div>
    ```
  - Kệ chính * (select: Kệ khu A–D từ A01 đến D05; cấm chọn E01 kèm chú thích rõ ràng)
  - Mô tả (textarea tùy chọn)
  - Ghi chú: *"Khi lưu: tồn khả dụng = 0, hàng lỗi = 0, chưa sinh ID vật lý, giá vốn được hình thành từ giao dịch kho, không nhập trực tiếp tại đây."*
  - Xóa bỏ hoàn toàn các trường thừa: Giá bán, Giá so sánh, Giá vốn nhập tay, Quản lý tồn kho bán âm, Vận chuyển, Cửa hàng chính, Kênh Shopee/Lazada...

- [ ] **Step 2: Cài đặt logic lưu SKU vào `CanifaStore` với trạng thái `active` ("Sử dụng")**

---

### Task 4: Drawer xem sản phẩm thuộc Danh mục trong `category_list.html`

**Files:**
- Modify: `FE/category_list.html`

- [ ] **Step 1: Xây dựng Drawer chi tiết danh mục `#drawerCategoryProducts`**
  - Khi click vào bất kỳ dòng nào trên bảng danh mục: Mở drawer trượt từ phải sang.
  - Hiển thị danh sách tất cả SKU thuộc danh mục đó: Mã SKU, Tên sản phẩm, Kệ chính, Tồn khả dụng, Trạng thái (Sử dụng / Không sử dụng).
  - Kèm nút *"Mở trong Danh sách SP"* dẫn sang `products_list.html?catCode=${c.code}`.

---

### Task 5: Tương tác danh sách: Click cả dòng mở chi tiết

**Files:**
- Modify: `FE/purchase_orders.html`
- Modify: `FE/stock_receiving.html`
- Modify: `FE/internal_export.html`
- Modify: `FE/return_orders.html`
- Modify: `FE/products_list.html`

- [ ] **Step 1: Thêm `cursor: pointer` và sự kiện click dòng `<tr>` mở chi tiết**
  - Click vào dòng mở ngay drawer/modal chi tiết tương ứng.
  - Thêm `event.stopPropagation()` trên checkbox và nút thao tác để tránh xung đột.

---

### Task 6: Bố cục cuộn nội bộ trong Card & Khắc phục tràn ngang màn hình

**Files:**
- Modify: `FE/shared_store.js`
- Modify: `FE/internal_export.html`
- Modify: `FE/stock_receiving.html`
- Modify: `FE/purchase_orders.html`
- Modify: `FE/return_orders.html`

- [ ] **Step 1: Cấu hình bảng danh sách cuộn nội bộ trong Card**
  ```css
  .card-table-wrapper {
    display: flex;
    flex-direction: column;
    height: calc(100vh - 185px);
    overflow: hidden;
  }
  .table-responsive-box {
    flex: 1;
    overflow-y: auto;
    overflow-x: auto;
  }
  .data-table thead th {
    position: sticky;
    top: 0;
    background: #f4f6f8;
    z-index: 5;
  }
  ```

- [ ] **Step 2: Khắc phục tràn ngang ở màn tạo phiếu xuất (`internal_export.html`)**
  - Bọc bảng chọn sản phẩm trong wrapper `overflow-x: auto; max-width: 100%; box-sizing: border-box;`.
  - Đảm bảo toàn bộ form nằm trọn vẹn trong khung màn hình, không bị nứt vỡ layout hay tràn ngang.

---

### Task 7: Dọn dẹp thanh Sidebar

**Files:**
- Modify: `FE/shared_store.js`

- [ ] **Step 1: Xóa mục "Nhà cung cấp" và "Vị trí lưu kho" khỏi Sidebar**
  - Chỉ giữ 2 mục này trong trang Cấu hình (`settings.html`).
  - Đổi nhãn "Tồn kho & Kiểm kê" thành "Tra cứu Tồn kho" (xóa bỏ khái niệm kiểm kê).

---

### Task 8: Dọn dẹp chi tiết Phiếu xuất trả hàng theo Ảnh 2

**Files:**
- Modify: `FE/return_orders.html`

- [ ] **Step 1: Xóa khối "Chi nhánh trả" và khối "Tag" theo đúng Ảnh 2**
  - Xóa thẻ `<div class="card"><div class="card-header">Chi nhánh trả</div>...</div>`.
  - Xóa thẻ `<div class="card"><div class="card-header"><span>Tag</span>...</div>...</div>`.

---

### Task 9: Dọn dẹp chi tiết Xuất kho nội bộ theo Ảnh 3

**Files:**
- Modify: `FE/internal_export.html`

- [ ] **Step 1: Xóa bỏ các trường sản xuất và tag theo đúng Ảnh 3**
  - Xóa các dòng: "Chi nhánh xuất: Cửa hàng chính", "Loại nghiệp vụ: Cấp phát sản xuất", "Mã tham chiếu / LSX: LSX-2026-108", "Tag".
  - Xóa bỏ modal / nút "Nạp định mức từ Lệnh sản xuất (BOM)".
  - Bộ phận nhận hàng chỉ là 3 bộ phận nội bộ: **Kinh doanh**, **Marketing**, **QC**.

---

### Task 10: Sửa lỗi mẫu in Phiếu nhập kho (PN), Chuẩn hóa in 1 trang A4 & Tải PDF

**Files:**
- Modify: `FE/stock_receiving.html`
- Modify: `FE/shared_store.js`
- Modify: `FE/purchase_orders.html`
- Modify: `FE/internal_export.html`
- Modify: `FE/return_orders.html`

- [ ] **Step 1: Xóa CSS xung đột ẩn trang in trong `FE/stock_receiving.html`**
  - Xóa `@media print { body * { visibility: hidden; } #printableOrderArea... }`.
  - Đảm bảo hàm `printReceipt()` in phiếu nhập kho rõ ràng, đầy đủ 3 chữ ký.

- [ ] **Step 2: Tinh chỉnh CSS in ấn compact đảm bảo $\le 10$ dòng nằm trọn trong 1 trang A4**
  - Margin trang in: `10mm 12mm 10mm 12mm`.
  - Padding ô bảng: `4px 6px`, font size: `11.5px`.
  - Đặt `page-break-inside: avoid` cho khối chữ ký và khối tổng kết tài chính.

- [ ] **Step 3: Tích hợp nút "Tải PDF" bên cạnh nút "In (A4)" cho cả 4 chứng từ (PO, PN, PX, PTH)**
  - Tích hợp `CanifaPrint.downloadPDF(htmlContent, filename)` tải file `.pdf` trực tiếp về máy.

---

### Task 11: Tìm kiếm & Lọc trên 1 dòng, Sắp xếp cột & Resizable columns

**Files:**
- Modify: `FE/shared_store.js`
- Modify: `FE/purchase_orders.html`
- Modify: `FE/stock_receiving.html`
- Modify: `FE/internal_export.html`
- Modify: `FE/return_orders.html`
- Modify: `FE/products_list.html`
- Modify: `FE/category_list.html`

- [ ] **Step 1: Gom ô Tìm kiếm + Nút lọc trên 1 dòng ngang**
  - Cập nhật `.filter-bar { display: flex; align-items: center; gap: 10px; flex-wrap: nowrap; overflow-x: auto; }`.

- [ ] **Step 2: Tiện ích Sắp xếp cột `CanifaUI.initSortableTable`**
  - Cho phép click vào bất kỳ cột nào để sort Tăng dần $\rightarrow$ Giảm dần $\rightarrow$ Mặc định kèm icon mũi tên $\uparrow\downarrow$.

- [ ] **Step 3: Tiện ích Co giãn độ rộng cột `CanifaUI.initResizableTable`**
  - Thêm thanh kéo `.col-resizer` ở mép phải các tiêu đề `<th>` cho phép kéo chuột tùy chỉnh độ rộng cột linh hoạt.

---

### Task 12: Kiểm thử hồi quy và Xác nhận nghiệm thu

**Files:**
- Test: `tests/test_v4_refinements.js`

- [ ] **Step 1: Chạy kiểm thử tự động xác nhận 100% quy tắc V4**
  - Chạy `node --test tests/test_v4_detail_and_print.js tests/test_v4_refinements.js`.
  - Xác nhận tất cả test cases đều PASS.
