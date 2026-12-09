# KẾ HOẠCH SỬA CODE — CANIFA WMS (giao cho agent Antigravity)

Mục đích: đưa BE + FE về trạng thái chạy được end-to-end trên XAMPP, đúng file quy trình đã chốt, và hoàn thành 2 yêu cầu mới (ảnh sản phẩm; cảnh báo tồn thấp + Tạo PO). Mỗi **Giai đoạn** bên dưới là một đợt giao việc độc lập, có tiêu chí nghiệm thu. Nên giao lần lượt, chạy thử xong giai đoạn trước mới sang giai đoạn sau.

Chú thích độ tin cậy: **[ĐÃ XÁC MINH]** = đã đọc code hoặc đã chạy thử ở FE; **[CẦN KIỂM TRA]** = chưa xác minh, agent phải mở code kiểm tra trước khi sửa.

---

## 0. Quy tắc chung cho agent (dán vào đầu mỗi lần giao việc)

1. Nguồn chuẩn nghiệp vụ là file `Canifa_quy_trinh_nghiep_vu_v5_anh_canh_bao_tao_PO.md`. Không thêm nghiệp vụ ngoài file này (không kiểm kê, điều chỉnh tồn, xuất hủy, công nợ, nguyên vật liệu, lô/hạn dùng, mã vạch, nhận vượt PO, vai trò Nhân viên kho).
2. Môi trường chạy: **XAMPP (Apache + MariaDB), phpMyAdmin, PHP 8.x, truy cập `http://localhost/...`**. SQL phải chạy được trên MariaDB; không dùng tính năng chỉ có ở MySQL 8. Kiểm tra cột/bảng tồn tại bằng `information_schema` (đã có `canifa_column_exists`), không dùng `ADD COLUMN IF NOT EXISTS`.
3. Mọi thay đổi CSDL viết thành file migration SQL riêng trong `BE/database/migrations/NNN_ten.sql`, chạy được nhiều lần (idempotent). Không xóa dữ liệu hiện có.
4. Sau mỗi giai đoạn: chạy `php -l` cho mọi file PHP đã sửa; liệt kê file đã đổi; ghi lại điều chưa chạy thử được.
5. Không sửa ngoài phạm vi giai đoạn đang giao. Gặp mâu thuẫn giữa code và quy trình thì ghi vào cuối báo cáo, không tự chọn.
6. **Giữ nguyên phong cách giao diện (UI) hiện có — áp dụng cho mọi giai đoạn:**
   - Mọi thành phần mới (khối ảnh, nút "Tạo PO", khung chi tiết danh mục, huy hiệu sắp hết/hết hàng, bảng, ô lọc, thông báo) phải **tái dùng** class CSS, màu, font, khoảng cách, bo góc, kiểu nút, kiểu bảng, kiểu huy hiệu của các màn hiện có. Không thêm thư viện UI/framework/font mới; không đổi biến màu hay style chung.
   - **Lấy mẫu từ màn tương tự trước khi viết:** khung chi tiết danh mục theo bố cục các trang chi tiết đang có (chi tiết chứng từ/sản phẩm); bộ lọc và bảng Báo cáo tồn kho theo các bảng/bộ lọc hiện có trong `reports.html`; nút "Tạo PO" theo kiểu nút hành động đang dùng ở các bảng khác; huy hiệu trạng thái dùng lại kiểu hiện có. Trước khi sửa, đọc 2–3 màn làm chuẩn và nêu rõ đã lấy mẫu từ màn nào. Chỗ nào chưa có mẫu sẵn thì **báo lại, không tự thiết kế**.
   - Không đổi bố cục, thanh điều hướng, màu, tên menu của các màn không thuộc phạm vi giai đoạn.
   - Ô ảnh: kích thước cố định, tỷ lệ vuông, `object-fit: cover` để bảng không vỡ; ảnh mặc định là biểu tượng đơn giản cùng tông màu giao diện hiện tại.
   - **Nghiệm thu giao diện sau mỗi giai đoạn:** chụp màn hình trước/sau (Playwright hoặc thủ công) cho mọi trang bị sửa và cho 2–3 trang không được phép đổi; so sánh để chắc không có thay đổi ngoài ý muốn. Lệch phong cách là lỗi, phải sửa trước khi bàn giao.

---

## 1. Chẩn đoán hiện trạng (căn cứ cho kế hoạch)

**Gốc rễ [ĐÃ XÁC MINH]:** FE và BE là hai hệ thống tách rời.
- FE (`FE/shared_store.js`, ~4.270 dòng) lưu dữ liệu trong `sessionStorage` (riêng từng tab). Đăng nhập là giả, mật khẩu cố định `123456`, không gọi `auth.php`.
- Chỉ ~12 chỗ trong FE gọi BE qua `CanifaAPI`, và đều sai hợp đồng:
  - sai `type`: FE gọi `receipt|return|issue`, BE chỉ nhận `pn|pth|px` (chỉ `po` khớp);
  - sai tên tham số: FE gửi `receipt_id|issue_id|return_id`, BE đọc `id`;
  - gọi action BE không có: `create_product`, `reject_receipt`.
- `CanifaAPI.get/post` (shared_store.js dòng ~4039–4072) bắt lỗi rồi chỉ `console.warn` và chạy tiếp bằng dữ liệu cục bộ, nên UI báo thành công dù BE từ chối.
- `getBaseURL()` chỉ nhận thư mục tên `Canifa_WMS` hoặc `BE`; đặt ở thư mục khác là 404 (và bị nuốt lỗi).

**Các lỗi người dùng nêu:**
- *Báo cáo không hiện dữ liệu* [ĐÃ XÁC MINH, đã tái hiện]: `reports.html` dòng ~704, `renderOverviewDashboard` gọi `getElementById('chartGroupStructureContainer')` (và `widgetTopValueItemsBox`) nhưng HTML không có hai phần tử này, `TypeError` làm `renderAllReportViews` dừng giữa chừng nên 3 bảng Tồn kho / Xuất-Nhập-Tồn / Sổ kho không được vẽ.
- *Thông báo không nhảy sang user khác* [ĐÃ XÁC MINH]: chuông (shared_store.js ~dòng 3307) chỉ đọc `st.notifications` trong `sessionStorage`; `pushNotification` không được gọi ở đâu; chuông chỉ có 4 thông báo cứng, không lọc theo vai trò, không đã đọc/đã xử lý. FE không hề gọi `notifications.php`.
- *Danh mục chỉ hiện sản phẩm* [ĐÃ XÁC MINH]: `category_list.html` bấm dòng chỉ mở drawer (`openCategoryDrawer`, dòng ~366) liệt kê SKU; không có thông tin danh mục (mô tả, đơn vị, ngày tạo, tổng hợp), không sửa/xóa. Lọc SKU theo danh mục dùng đoạn code cứng theo tên (`'Áo khoác'`, `'Áo polo'`, dòng ~376–380). Form tạo danh mục `maxlength="4"` trong khi quy trình quy định mã 2 chữ.

**BE lệch quy trình [ĐÃ XÁC MINH]:**
- `BE/api/documents.php` chặn tự xác nhận: dòng ~52 (PN: người duyệt không được xác nhận), ~60 (PX: người duyệt và cả người lập không được xác nhận), ~66 (PTH: người duyệt không được xác nhận). Quy trình không có ràng buộc này; Trưởng kho lập PX rồi xác nhận là luồng bình thường.
- `create_receipt` (dòng ~46) chỉ cho `warehouse_manager`, `director`; thiếu `accountant` trong khi cả 3 vai trò được lập chứng từ.
- `doc_low_stock_notification` (dòng ~20): chống lặp bằng `LIKE '%sku%'` trong 24 giờ; gửi cho cả 3 vai trò (trừ người thao tác); link `inventory_list.html`. Quy trình: chỉ Trưởng kho; chỉ khi tồn từ >5 xuống ≤5; mở màn báo cáo.
- `BE/bootstrap.php`: `canifa_db()` (dòng 3) chạy migrate + seed + normalize + sync snapshot ở **mọi request**; `canifa_migrate` (dòng ~60–62) xóa/vô hiệu hóa nhà cung cấp có mã khác 5 mã cứng `NCC_THANHCONG…` (quy trình dùng NCC001–NCC005); `canifa_sync_snapshot` ghi lại JSON `App_State` sau mỗi thao tác.
- Số chứng từ `doc_num` (documents.php dòng ~9–11) tính `MAX+1` không khóa, dễ trùng khi tạo đồng thời.
- Tin nhắn thông báo PO nhận một phần dùng `po_id` nội bộ thay vì số PO.

**Nghiệp vụ cũ còn sót trong FE [CẦN KIỂM TRA bằng grep]:** nguyên vật liệu, vật tư phụ, `groupType`, lô/`hasLot`, kiểm kê/`stocktake`, mã vạch, `warehouse_staff`/Nhân viên kho, `approve_over_po`, luồng "nhận vượt PO / Khu chờ duyệt". Quyền trong `ROLE_INFO` cho Trưởng kho vẫn có `approve_po`, `approve_issue`; còn quyền kiểm kê/thanh toán.

**Trùng lặp file [CẦN KIỂM TRA bằng md5sum]:** `FE/overview.html` giống `FE/index.html`; `FE/stock2.html` là bản cũ của `FE/stock_receiving.html`.

**Test [ĐÃ XÁC MINH]:** 9/14 file trong `tests/` đạt, 5 file lỗi do gọi hàm đã bị xóa (`store.createProduct`, `createPO`…).

---

## GIAI ĐOẠN 1 — Nền tảng BE (làm trước tiên)

**1.1 Tách khởi tạo khỏi mỗi request.**
Đưa `canifa_migrate`, `seed_canifa`, `ensure_demo_credentials`, `normalize_legacy_products`, `ensure_admin_state`, `canifa_sync_snapshot` ra khỏi `canifa_db()`. Tạo `BE/setup.php` (chạy một lần bằng trình duyệt `http://localhost/.../BE/setup.php` hoặc CLI; chặn chạy lại nếu đã cài trừ khi có tham số `?force=1`). `canifa_db()` chỉ tạo kết nối PDO.
Nghiệm thu: chạy một request `ping.php` không phát sinh câu lệnh DDL/seed nào (bật general log kiểm tra hoặc đo thời gian < 50 ms).

**1.2 Bỏ phụ thuộc `App_State`.**
Gỡ lời gọi `doc_sync_snapshot`/`canifa_sync_snapshot` ở cuối các thao tác ghi. `state.php` giữ lại ở chế độ chỉ-đọc hoặc xóa nếu FE không dùng nữa.

**1.3 Nhà cung cấp theo quy trình mục 2.**
Seed đúng 5 nhà cung cấp `NCC001..NCC005` với tên: Xưởng may Hưng Thịnh; Công ty TNHH May Bắc Việt; Công ty TNHH Dệt may Đông Á; Xưởng may An Phát; Công ty TNHH Thời trang Minh Long. Xóa đoạn xóa/vô hiệu hóa "extras" (bootstrap.php ~61–62) và danh sách mã cứng ở `canifa_sync_snapshot` (~88). Nhà cung cấp đã phát sinh chứng từ không xóa, chỉ chuyển Không sử dụng (đã đúng ở chỗ khác, chỉ kiểm lại).

**1.4 Đăng nhập thật.**
Kiểm tra `BE/api/auth.php` [CẦN KIỂM TRA]: phải có `login`, `logout`, và `me` (trả user đang đăng nhập từ session). Thiếu `me` thì bổ sung. Tài khoản theo quy trình mục 4: `truongkho01` (Trần Minh Đức, Trưởng kho), `ketoan01` (Lê Thu Hà, Kế toán), `bgd01` (Nguyễn Văn An, BGĐ). Mật khẩu demo đặt trong `setup.php`, ghi rõ trong README; lưu băm `password_hash`.

**1.5 Số chứng từ không trùng.**
Trong `doc_num`, bọc việc tạo số + INSERT bằng vòng thử lại tối đa 3 lần khi gặp lỗi trùng khóa (SQLSTATE 23000), hoặc dùng bảng đếm `Doc_Counters(prefix, ymd, last_no)` + `SELECT ... FOR UPDATE`. Định dạng giữ nguyên: `PO|PN|PX|PTH` + `yyyymmdd` + `-` + 3 chữ số.

**1.6 Sửa tin nhắn thông báo** dùng số chứng từ (`po_number`) thay vì id nội bộ.

---

## GIAI ĐOẠN 2 — BE bám quy trình đã chốt

| # | Việc | Vị trí | Tiêu chí nghiệm thu |
|---|---|---|---|
| 2.1 | Bỏ 3 ràng buộc tự xác nhận | documents.php ~52, ~60 (cả hai điều kiện), ~66 | Trưởng kho lập PX rồi xác nhận được; BGĐ duyệt rồi xác nhận được. Vẫn kiểm vai trò: Kế toán không xác nhận được |
| 2.2 | Cho Kế toán lập PN | `create_receipt` ~46: thêm `accountant` | Kế toán tạo được PN; các action lập/sửa/xóa còn lại giữ nguyên |
| 2.3 | Giữ nguyên: Kế toán/BGĐ được tự duyệt chứng từ mình lập | documents.php ~42, 50, 58, 64 | Điều kiện hiện tại `created_by===user && !in_array(role,[accountant,director])` đã đúng quy trình; chỉ kiểm tra, không đổi |
| 2.4 | Đơn vị tính chỉ `Cái` | resources.php: danh sách `['Cái','Đôi','Bộ','Cuộn']` [CẦN KIỂM TRA] | Tạo SKU với đơn vị khác bị từ chối |
| 2.5 | Mã danh mục đúng 2 chữ in hoa | resources.php (create/update categories) [CẦN KIỂM TRA] | Mã 1 hoặc 3 ký tự bị từ chối ở BE |
| 2.6 | Không dùng `Products.min_stock` | schema/`resources.php` | Ngưỡng cố định 5 là hằng số trong BE (`define('LOW_STOCK_THRESHOLD',5)`); cột `min_stock` không còn được đọc/ghi (có thể để nguyên cột) |
| 2.7 | Nạp tồn đầu kỳ chỉ nhận hàng Đạt chuẩn | `create_opening_stock` ~67 [CẦN KIỂM TRA] | Dòng có trạng thái Lỗi bị từ chối; SKU đã có giao dịch kho xác nhận thì không được nạp (quy trình mục 11, theo từng SKU) |
| 2.8 | Xác nhận muộn bắt buộc lý do; xác nhận sớm chỉ cảnh báo | `confirm_receipt/issue/return` [CẦN KIỂM TRA] | So sánh theo ngày lịch; lý do lưu trên chứng từ và nhật ký |

---

## GIAI ĐOẠN 3 — FE nối BE (luồng cốt lõi)

**Nguyên tắc:** BE là nguồn dữ liệu duy nhất. Không còn dữ liệu nghiệp vụ trong `sessionStorage`. Không fallback cục bộ khi API lỗi.

**3.1 Lớp gọi API.** Viết lại `CanifaAPI` (shared_store.js ~4039) hoặc tách `FE/api_client.js`:
- Base URL lấy từ `FE/config.js` (`window.CANIFA_API_BASE`), mặc định tính từ `location` theo dạng tương đối `../BE/api` (chạy được cả khi thư mục có dấu cách).
- `get/post` ném lỗi khi HTTP lỗi hoặc `ok:false`; hiển thị `error` của BE bằng toast; trả 401 thì chuyển về `login.html`.
- Xóa mọi `console.warn ... fallback local`.

**3.2 Đăng nhập và phiên.**
- `login.html` gọi `auth.php` (`action=login`). Mọi trang khác gọi `auth.php?action=me` khi tải; chưa đăng nhập thì chuyển về `login.html`.
- Bỏ ô "Chuyển nhanh vai trò (kiểm thử quyền)": đổi vai trò bằng đăng xuất/đăng nhập tài khoản khác.
- Menu và nút hiển thị theo `role` từ BE.

**3.3 Lớp dữ liệu.** Chọn cách ít xáo trộn nhất: giữ các hàm đọc đồng bộ của trang, nhưng cấp dữ liệu từ bộ nhớ đệm nạp từ BE **trước khi vẽ trang** (`await CanifaStore.ready([...])`). Mọi thao tác ghi: gọi API → thành công thì nạp lại phần đệm → vẽ lại. Cấm sửa trực tiếp đệm.

**3.4 Bảng đối chiếu hợp đồng API (FE phải sửa theo BE, không sửa BE theo FE):**

| FE đang gọi | Phải gọi |
|---|---|
| `documents.php?type=receipt&id=…` | `documents.php?type=pn&id=…` |
| `…type=issue…` | `…type=px…` |
| `…type=return…` | `…type=pth…` |
| `approve_receipt {receipt_id}` | `approve_receipt {id, status:'approved'}` |
| `reject_receipt {receipt_id, reason}` | `approve_receipt {id, status:'rejected', reason}` |
| `approve_issue {issue_id}` | `approve_issue {id, status}` |
| `approve_return {return_id}` | `approve_return {id, status}` |
| `create_product` (action) | `resources.php` resource `products` |
| dùng `order.code` (số chứng từ) làm khóa | dùng `id` nội bộ của BE làm khóa, `*_number` chỉ để hiển thị |

**3.5 Thông báo (chuông).**
- Thay `st.notifications` bằng `GET notifications.php`, tự làm mới mỗi 10–15 giây và khi tab lấy lại focus; hiện số chưa đọc.
- Bấm thông báo → `POST notifications.php {action:'read', id}` rồi chuyển tới `link`. Nếu người cùng vai trò đã xử lý (`handled_by`, BE trả 409) → mở chế độ chỉ xem và ghi "Đã xử lý bởi …".
- Xóa 4 thông báo cứng và toàn bộ `pushNotification` ở FE.

**3.6 Dọn nghiệp vụ cũ ở FE.** Dùng grep danh sách ở mục 1 để xóa/ẩn: nguyên vật liệu, vật tư phụ, lô, kiểm kê, mã vạch, nhận vượt PO / Khu chờ duyệt, thanh toán. `ROLE_INFO`: chỉ 3 vai trò; Trưởng kho không có `approve_*`; Kế toán không xác nhận thực hiện; BGĐ toàn quyền. Vị trí lưu kho chỉ xem (cấu hình cố định Khu A–E).

**3.7 Trang theo thứ tự ưu tiên (luồng cốt lõi):**
`login` → `products_list` / `create_product` / `product_detail` → `category_list` / `create_category` → `suppliers` → `purchase_orders` → `stock_receiving` → `internal_export` → `return_orders` → `inventory_list` → `reports` → chuông thông báo.
Giai đoạn sau (không làm lần này): `settings`, `warehouse_locations` (chỉ giữ xem), `product_import` / `product_export` (CSV).

**3.8 Trùng lặp và test.** Xác nhận bằng `md5sum` rồi xóa hoặc chuyển hướng `overview.html`/`stock2.html`; cập nhật `tests/` cho khớp API mới.

Nghiệm thu giai đoạn 3 (chạy bằng 2 trình duyệt hoặc 1 cửa sổ ẩn danh):
1. `truongkho01` lập PX → trong ≤15 giây chuông của `ketoan01` và `bgd01` có thông báo; một trong hai duyệt → người kia thấy "Đã xử lý bởi …".
2. Sau khi duyệt, `truongkho01` nhận thông báo, xác nhận xuất; tồn trong DB (phpMyAdmin) giảm đúng; ID chuyển `ISSUED`.
3. Tắt `Apache`/đổi sai base URL → UI hiện lỗi rõ ràng, không báo "thành công".
4. Đổi tên thư mục dự án (ví dụ `Canifa_WMS - test`) vẫn chạy.

---

## GIAI ĐOẠN 4 — Sửa Báo cáo và Danh mục

**4.1 Báo cáo (`reports.html`).**
- Sửa lỗi dòng ~704: thêm đủ các phần tử (`chartGroupStructureContainer`, `widgetTopValueItemsBox`) hoặc bỏ widget; bọc từng hàm vẽ bằng `try/catch` để một widget lỗi không chặn các bảng khác.
- Bỏ nhóm "Nguyên vật liệu / Vật tư phụ"; nhóm theo danh mục hiện có.
- Dữ liệu từ BE: Báo cáo tồn kho (`documents.php?type=inventory`); Xuất-Nhập-Tồn và Sổ kho từ `Inventory_Logs` [CẦN KIỂM TRA endpoint đã có chưa; chưa có thì thêm `BE/api/reports.php`]. XNT chọn khoảng ngày theo **Ngày xác nhận**, tách Đạt chuẩn và Lỗi. Giá trị dùng giá chưa thuế; Trưởng kho chỉ thấy số lượng, Kế toán/BGĐ thấy thêm giá trị.
- Trang đọc tham số URL để mở đúng tab và bộ lọc (dùng ở Giai đoạn 6): `reports.html?tab=inventory&filter=low&model=AO-0001`.
- **Bảng nào cũng có 3 trạng thái hiển thị rõ ràng:** đang tải; không có dữ liệu (thông báo "Chưa có dữ liệu trong khoảng/bộ lọc này", không để bảng trắng hay lỗi); lỗi tải (thông báo + nút "Thử lại"). Hàm tổng hợp phải chịu được giá trị `null`/mảng rỗng/mẫu không có ảnh/SKU chưa có tồn (không chia cho 0, không đọc thuộc tính của `undefined`).
- Báo cáo phải phản ánh **mọi trạng thái chứng từ và mọi loại giao dịch** theo mục 4.3 (ma trận bao phủ). Chỉ giao dịch **đã xác nhận** mới làm đổi số tồn/XNT/Sổ kho; chứng từ Chờ duyệt, Đã duyệt, Từ chối, Đã hủy không được cộng/trừ vào các báo cáo này.
Nghiệm thu: mở `reports.html` bằng cả 3 vai trò, không có lỗi console; 3 bảng có dữ liệu; Trưởng kho không thấy cột giá trị.

**4.2 Danh mục.**
- Thêm cột cho `Categories` (migration): `description TEXT NULL`, `unit VARCHAR(40) NOT NULL DEFAULT 'Cái'`, `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`, `created_by VARCHAR(64) NULL`.
- API chi tiết `resources.php?resource=categories&id=…` trả thông tin danh mục + tổng hợp: số mẫu, số SKU, tổng tồn khả dụng, số SKU sắp hết/hết hàng.
- FE: bấm "xem" một danh mục mở trang/khung **chi tiết gồm hai khối**: (1) Thông tin danh mục: mã, tên, đơn vị tính, mô tả, ngày tạo, người tạo, trạng thái, tổng hợp; nút **Sửa** (Trưởng kho, BGĐ) và nút **Xóa** (chỉ hiện khi danh mục chưa có SKU); (2) Bảng sản phẩm thuộc danh mục (SKU, tên, màu, size, kệ, tồn khả dụng, trạng thái, cờ sắp hết).
- Lọc SKU theo `category_id`, bỏ đoạn code cứng theo tên; form tạo danh mục `maxlength="2"`, tự viết hoa.
- **Trạng thái và ràng buộc danh mục (BE kiểm tra, FE hiển thị lý do):** `Categories.status` nhận `active`/`inactive` (hiển thị **Hoạt động/Ngưng hoạt động**). **Xóa** chỉ khi không có bản ghi `Products` nào thuộc danh mục (kể cả SKU inactive). **Chuyển sang Ngưng hoạt động** chỉ khi mọi SKU của danh mục đã inactive; không tự ngừng hàng loạt SKU. Danh mục inactive: không tạo SKU mới (kể cả CSV), không hiện trong danh sách chọn; SKU cũ/lịch sử/báo cáo vẫn hiển thị; bật lại được. **Sửa:** `code` và `unit` bị khóa khi danh mục đã có SKU; tên/mô tả sửa tự do. Kế toán chỉ xem; Trưởng kho và BGĐ được thao tác; ghi nhật ký. Lỗi trả về nêu lý do cụ thể (số SKU còn Sử dụng).
Nghiệm thu bổ sung: danh mục có SKU → Xóa bị chặn; còn SKU Sử dụng → Ngưng hoạt động bị chặn, ngừng hết SKU rồi ngừng được; danh mục inactive không xuất hiện khi tạo SKU/CSV; đổi mã danh mục đã có SKU bị chặn.
Nghiệm thu: tạo danh mục mới → bấm xem thấy đủ thông tin + danh sách SKU đúng của danh mục đó; xóa danh mục còn SKU bị chặn.

**4.3 Dữ liệu demo đủ để báo cáo đầy đủ (bổ sung dữ liệu ở các module).**
Mục tiêu: sau khi nạp dữ liệu, **mọi báo cáo, mọi bộ lọc và mọi trạng thái đều có ít nhất một dòng dữ liệu để kiểm tra**, không phải tự nhập tay. Hiện đã có `BE/database/demo_giao_dich_48.sql` (12 PO/12 PN/12 PX/12 PTH) và `demo_trang_thai_10.sql`, nhưng README ghi "một số chi tiết chỉ thêm nếu CSDL có ID vật lý phù hợp" và chúng phụ thuộc dữ liệu nền [CẦN KIỂM TRA: chạy hai file trên CSDL sạch, chép lại phần nào thực sự được tạo/bỏ qua]. Việc cần làm:
1. Tạo `BE/database/seed_demo_bao_cao.sql` (idempotent, chỉ chạy trên CSDL demo, không xóa dữ liệu thật; dùng tiền tố mã `DEMO-` để dễ nhận biết và dọn) **thay thế hai file demo cũ nếu chúng không chạy sạch**, hoặc bổ sung nếu chạy tốt. Dữ liệu phải đi qua đúng quy tắc nghiệp vụ (ID đơn vị, `Inventory`, `Inventory_Logs`, giá vốn bình quân nhất quán), không ghi số tồn "ma" lệch với sổ kho.
2. **Ma trận bao phủ tối thiểu** (mỗi ô ≥ 1 chứng từ):
   - PO: Chờ duyệt, Đã duyệt, Nhận một phần, Hoàn thành/Đã đóng, Từ chối, Đã hủy.
   - PN: Chờ duyệt, Đã duyệt (chưa xác nhận), Đã nhập (có cả hàng Đạt chuẩn và Lỗi), Từ chối, Đã hủy; có PN xác nhận **muộn** hơn ngày dự kiến kèm lý do.
   - PX: Chờ duyệt, Đã duyệt, Đã xuất (nhiều bộ phận nhận và nhiều lý do khác nhau), Từ chối, Đã hủy.
   - PTH: Chờ duyệt, Đã duyệt, Đã trả hàng, Từ chối, Đã hủy; có 1 PTH tham chiếu **nhiều PN** cùng nhà cung cấp.
   - Tồn kho: SKU **hết hàng (0)**, SKU **sắp hết (1–5)** nhiều size/màu của cùng một mẫu (để thử thông báo gộp theo mẫu), SKU tồn nhiều, SKU **Không sử dụng**, SKU có hàng **Lỗi chờ trả ở Khu E**, SKU chỉ có tồn đầu kỳ, SKU mới chưa phát sinh giao dịch.
   - Nhà cung cấp: cả 5 NCC đều có ít nhất một PO/PN; đơn giá thay đổi giữa các PN của cùng SKU (để thử giá vốn bình quân và đơn giá gần nhất khi bấm "Tạo PO").
   - PO còn dở dang cho một SKU đang sắp hết (để cột "số lượng đang nằm trong PO chưa hoàn tất" có giá trị).
   - Danh mục: đủ 4 danh mục mẫu, có 1 danh mục trống (thử Xóa) và 1 danh mục có SKU; có ảnh cho một số mẫu/màu, **cố ý để trống một số** để thử ảnh dự phòng và ảnh mặc định (sau Giai đoạn 5).
   - Thời gian: giao dịch rải ít nhất **3 tháng**, gồm cả tháng hiện tại, để thử bộ lọc khoảng ngày của XNT và số dư đầu kỳ ≠ 0.
   - Người dùng: chứng từ do cả 3 vai trò lập/duyệt/xác nhận (thử nhật ký, lọc theo người).
3. **Bảng đối chiếu báo cáo (viết thành truy vấn kiểm tra ở cuối file seed):** (a) tổng tồn khả dụng theo `Inventory` = số ID trạng thái Đạt chuẩn trong `Product_Units`; (b) với từng SKU: số dư đầu kỳ + nhập − xuất/trả = số dư cuối kỳ trong XNT, và số dư cuối cùng trong Sổ kho = `Inventory`; (c) số lượng Lỗi = số ID Lỗi tại Khu E; (d) không có ID nào đồng thời nằm trong hai chứng từ chưa xác nhận; (e) không có SKU âm tồn. Truy vấn nào lệch phải in ra dòng lệch.
4. **Báo cáo dữ liệu cho người dùng:** agent liệt kê (số lượng) mỗi loại chứng từ/trạng thái/SKU sau khi nạp, đối chiếu ma trận ở mục 2; ô nào thiếu thì bổ sung dữ liệu, không bỏ qua.
5. **Kiểm tra từng loại báo cáo** (Báo cáo tồn kho, Xuất-Nhập-Tồn, Sổ kho, và các widget tổng quan hiện có trong `reports.html`/`overview.html`): với mỗi báo cáo, thử mọi bộ lọc (Tất cả/Sắp hết/Hết hàng/theo mẫu; khoảng ngày; theo SKU/loại chứng từ) và cả trường hợp bộ lọc cho kết quả rỗng; chụp màn hình cho 3 vai trò.
Nghiệm thu giai đoạn 4.3: CSDL sạch → chạy schema + migration + seed → mở `reports.html` không lỗi console; đủ mọi ô của ma trận; các truy vấn đối chiếu không có dòng lệch; chạy seed lần hai không nhân đôi dữ liệu.

**4.4 Xóa mềm toàn hệ thống.**
Quy tắc: **tất cả thao tác xóa trên hệ thống, không có ngoại lệ, chỉ là xóa mềm**; bản ghi vẫn còn trong CSDL.
- Migration thêm `deleted_at DATETIME NULL`, `deleted_by VARCHAR(64) NULL` (và `delete_reason` nếu cần) cho **mọi bảng có thao tác xóa**, tối thiểu: `Categories`, `Products`, `Purchase_Orders`, `Receive_Orders`/PN, PX, PTH (và các bảng dòng chi tiết nếu truy vấn riêng), `Product_Images`. Kiểm tra tên bảng thật trong `schema.sql`/bootstrap [CẦN KIỂM TRA].
- Rà **mọi** chỗ có `DELETE FROM` trong `BE/**/*.php` (grep) và đổi thành `UPDATE … SET deleted_at=NOW(), deleted_by=?`. **Không có ngoại lệ:** kể cả dòng chi tiết chứng từ, thông báo, dữ liệu nhập khẩu CSV, ảnh, phiên/token (nếu cần dọn phiên đăng nhập thì dùng cột hết hạn/vô hiệu hóa, không `DELETE`). Báo cáo cuối giai đoạn liệt kê từng chỗ đã đổi.
- Mọi truy vấn đọc (danh sách, chi tiết, báo cáo, XNT, sổ kho, danh sách chọn, đếm thông báo, kiểm tra trùng mã/giới hạn) thêm điều kiện `deleted_at IS NULL`; dùng view hoặc hàm dùng chung để không sót. Xóa chứng từ Chờ duyệt phải **giải phóng ID/giữ chỗ** đã chọn (PX/PTH) và không còn chặn việc lập PN cho PO.
- Mã/số chứng từ, mã danh mục, mã SKU của bản ghi đã xóa mềm **vẫn được giữ chỗ**, không cấp lại (giữ ràng buộc UNIQUE; thông báo "mã đã từng được sử dụng" khi trùng).
- Ghi nhật ký (`Audit_Logs`) mọi lần xóa; xóa ảnh = đánh dấu xóa, **không** xóa file vật lý. FE không có nút khôi phục; có thể cung cấp file SQL khôi phục thủ công cho quản trị CSDL.
- Giai đoạn 5, 6 (ảnh, cảnh báo) phải tuân thủ: không dùng `DELETE`.
Nghiệm thu: xóa một PO Chờ duyệt, một danh mục trống, một ảnh → biến mất khỏi giao diện/báo cáo nhưng vẫn có dòng trong CSDL với `deleted_at`; `grep -rn "DELETE FROM\|DELETE " BE` không còn dòng nào (kể cả `TRUNCATE`, `ON DELETE CASCADE` không được tạo ra hành vi xóa thật; kiểm tra khóa ngoại trong schema).

**4.5 Sửa SKU: kệ chính, màu, size và nguyên tắc thay đổi dữ liệu gốc.**
- BE cho Trưởng kho và BGĐ sửa `primary_shelf_id`, `color_code`, `size` (và tên, mô tả) của SKU **kể cả khi đã có giao dịch**; Kế toán chỉ xem. **Không đổi `sku` (mã)**, `category_id`, `model_code`. Chặn nếu bộ (`model_code`, `color_code`, `size`) trùng SKU khác (kể cả SKU xóa mềm). Ghi nhật ký giá trị cũ → mới.
- FE form sửa SKU mở khóa 3 trường trên; hiển thị/lọc theo thuộc tính hiện tại (không parse màu/size từ chuỗi SKU). Rà mọi chỗ code đang tách màu/size từ chuỗi `sku` và đổi sang đọc cột [CẦN KIỂM TRA].
- Ảnh tra theo (`model_code`, `color_code` hiện tại của SKU); báo cáo/cảnh báo gom theo cột hiện tại.
- **Bản chụp trên chứng từ:** dòng chứng từ lưu `sku`, tên, màu, size (và tên nhà cung cấp trên chứng từ) tại thời điểm lập; sửa chứng từ ở Chờ duyệt thì cập nhật lại bản chụp; từ Đã duyệt thì khóa, không đổi theo dữ liệu gốc. Sổ kho (`Inventory_Logs`) lưu thông tin tại thời điểm giao dịch. [CẦN KIỂM TRA code hiện tại đang lưu bản chụp hay chỉ join dữ liệu gốc; nếu chỉ join thì thêm cột bản chụp + migration điền ngược từ dữ liệu hiện có.]
Nghiệm thu: sửa màu/size/kệ chính của SKU đã có PO Đã duyệt → PO đó vẫn hiển thị màu/size cũ, PO mới và báo cáo hiển thị giá trị mới; sửa PO Chờ duyệt → cập nhật theo giá trị mới; sửa thành bộ trùng bị chặn; nhật ký có bản ghi cũ/mới.

---

## GIAI ĐOẠN 5 — Yêu cầu 1: ảnh sản phẩm theo mẫu + màu

**Quyết định đã chốt:** ảnh gắn theo **mẫu + màu** (giống Shopee Seller: ảnh theo nhóm phân loại đầu tiên là màu, các size dùng chung). Ngoài ra mỗi mẫu có **ảnh đại diện**; màu nào chưa có ảnh thì dùng ảnh đại diện; chưa có gì thì hiện ảnh giữ chỗ.

**5.1 Migration** (`Products` đã có `model_code CHAR(4)` và `color_code CHAR(2)` [ĐÃ XÁC MINH]):
```sql
CREATE TABLE IF NOT EXISTS Product_Images (
  id VARCHAR(64) PRIMARY KEY,
  model_code CHAR(4) NOT NULL,
  color_code CHAR(2) NOT NULL DEFAULT '--',   -- '--' = ảnh đại diện của mẫu
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NULL,
  mime VARCHAR(40) NOT NULL,
  size_bytes INT NOT NULL,
  uploaded_by VARCHAR(64) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_model_color (model_code, color_code),
  KEY idx_model (model_code)
) ENGINE=InnoDB;
```
Mỗi cặp (mẫu, màu) một ảnh; tải lên lại thì thay ảnh cũ và xóa file cũ.

**5.2 API** (`resources.php`, resource `product_images`):
- `GET ?model_code=AO-0001`… trả danh sách ảnh của mẫu; các API danh sách/chi tiết SKU trả thêm `image_url` đã giải quyết theo thứ tự: ảnh (mẫu, màu) → ảnh đại diện mẫu → `null`.
- `POST` multipart (`model_code`, `color_code` hoặc `--`, file). Quyền: Trưởng kho và BGĐ; Kế toán chỉ xem.
- `DELETE ?id=…`. Mọi thao tác ghi `Audit_Logs`.

**5.3 Bảo mật upload (bắt buộc):**
- Chỉ nhận `image/jpeg`, `image/png`, `image/webp`; kiểm tra bằng `finfo` **và** `getimagesize` (không tin phần mở rộng hay `Content-Type` của client); tối đa 2 MB; giới hạn kích thước điểm ảnh (ví dụ ≤ 4000×4000).
- Tên file lưu là chuỗi ngẫu nhiên `bin2hex(random_bytes(16))` + phần mở rộng theo mime đã kiểm; không dùng tên gốc.
- Lưu ở `BE/uploads/products/`; thêm `.htaccess` trong thư mục này: tắt thực thi script (`php_flag engine off`, `RemoveHandler .php .phtml .php3 .php5`, `Options -ExecCGI -Indexes`).
- Khuyến nghị: tái mã hóa ảnh bằng GD (`imagecreatefrom*` → `imagewebp/jpeg`) để loại metadata và payload ẩn.

**5.4 FE:**
- `create_product` / `product_detail`: khối "Hình ảnh" gồm ô **ảnh đại diện mẫu** và lưới **ảnh theo từng màu** của mẫu (liệt kê màu đang có SKU); tải lên, xem trước, thay, xóa.
- Hiện ảnh thu nhỏ ở: danh sách sản phẩm, chi tiết SKU, bộ chọn SKU khi lập PO/PN/PX/PTH, Báo cáo tồn kho (Giai đoạn 6).
- Nhập CSV không đổi; ảnh tải lên sau.

Nghiệm thu: tải 1 ảnh đại diện + 2 ảnh màu cho một mẫu có 3 màu → SKU màu có ảnh hiện ảnh màu, SKU màu thứ 3 hiện ảnh đại diện; tải file `.php` đổi đuôi `.jpg` bị từ chối; truy cập trực tiếp một file trong `uploads/` hiện ảnh, nhưng mọi file `.php` đặt thử trong thư mục không chạy được.

---

## GIAI ĐOẠN 6 — Yêu cầu 2: cảnh báo tồn thấp gộp theo mẫu + Tạo PO

**Quy tắc đã chốt (cập nhật quy trình mục 7.1 và 9):**
- Cảnh báo tính theo **từng SKU** (SKU là một biến thể mẫu+màu+size); ngưỡng cố định **5** (tồn khả dụng ≤ 5, gồm cả 0 = hết hàng); hàng Lỗi/Khu E không tính.
- **Thông báo gộp theo mẫu**, gửi **Trưởng kho** (mọi tài khoản Trưởng kho đang hoạt động). Bấm thông báo → mở **màn Báo cáo tồn kho** đã lọc. Từ báo cáo, mỗi dòng SKU sắp hết/hết hàng có **nút "Tạo PO"** → chuyển sang màn tạo PO điền sẵn thông tin, **số lượng để trống**. Hệ thống không tự tạo PO.

**6.1 Migration:**
```sql
CREATE TABLE IF NOT EXISTS Low_Stock_Alerts (
  product_id VARCHAR(64) PRIMARY KEY,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  alerted_at TIMESTAMP NULL,
  cleared_at TIMESTAMP NULL,
  FOREIGN KEY (product_id) REFERENCES Products(id)
) ENGINE=InnoDB;
ALTER TABLE Notifications ADD COLUMN ref_key VARCHAR(100) NULL;   -- chỉ chạy khi chưa có cột (kiểm information_schema)
```

**6.2 Hàm đánh giá tồn thấp** `canifa_evaluate_low_stock(PDO $pdo, array $productIds)` thay `doc_low_stock_notification` (documents.php ~20):
- Với mỗi SKU Đang sử dụng: nếu `available_qty <= 5` và alert chưa active → đặt `is_active=1`, `alerted_at=NOW()`; nếu `available_qty > 5` và alert đang active → `is_active=0`, `cleared_at=NOW()`.
- Chỉ **các SKU vừa chuyển sang active** mới tạo/cập nhật thông báo (không lặp khi tồn vẫn ≤5).
- Gọi trong cùng transaction, sau mọi thay đổi `Inventory.available_qty`: `confirm_receipt`, `confirm_issue`, `change_unit_status`, `create_opening_stock`, và khi tạo/kích hoạt SKU (tồn 0).

**6.3 Thông báo gộp theo mẫu:**
- Khóa gộp `ref_key = 'LOWSTOCK:' + model_code` (ví dụ `LOWSTOCK:AO-0001`).
- Nếu người nhận đã có thông báo **chưa đọc** cùng `ref_key` → cập nhật `message`, `created_at` (không tạo mới). Nếu chưa có hoặc đã đọc → tạo mới.
- `title`: "Cảnh báo tồn thấp". `message`: "{tên mẫu}: {n} SKU sắp hết/hết hàng" (n = số SKU **đang active** của mẫu). Không loại người thao tác khỏi danh sách nhận (bỏ điều kiện `id<>?`).
- `link`: `reports.html?tab=inventory&filter=low&model={model_code}`.

**6.4 Báo cáo tồn kho (`reports.html`):**
- Tab Tồn kho có bộ lọc: Tất cả / Sắp hết (1–5) / Hết hàng (0) / theo mẫu. Khi mở bằng link thông báo thì chọn sẵn bộ lọc và mẫu.
- Hiển thị **từng SKU**, nhóm dưới mẫu, kèm ảnh: SKU, màu, size, tồn khả dụng, hàng Lỗi chờ trả, **số lượng đang có trên PO chờ nhận** (số đặt trừ số đã nhận của các PO Đã duyệt/Nhận một phần), kệ chính.
- Cột thao tác: nút **"Tạo PO"** ở dòng SKU có tồn ≤ 5. (Tùy chọn: chọn nhiều dòng cùng nhà cung cấp → "Tạo PO cho các dòng đã chọn".)

**6.5 Điền sẵn màn tạo PO:**
- Link: `purchase_orders.html?action=create&sku=AO-0001-DE-S&sku=AO-0001-DE-M…` (lặp `sku` khi chọn nhiều).
- Điền sẵn: các dòng SKU (kèm ảnh); **nhà cung cấp** = nhà cung cấp của PN đã xác nhận gần nhất của SKU đó (các SKU khác nhà cung cấp thì để trống ô nhà cung cấp); **đơn giá chưa thuế** = đơn giá gần nhất (cho sửa). **Số lượng để trống và bắt buộc nhập**; người dùng tự nhập, hệ thống không đề xuất số lượng.
- Chỉ nhận SKU đang Sử dụng (đã đúng quy trình).

Nghiệm thu:
1. SKU tồn 6 → xuất 1 (còn 5): `truongkho01` nhận **1** thông báo; xuất tiếp (còn 4): **không** thêm thông báo mới cho SKU này.
2. SKU thứ hai cùng mẫu tụt ≤5 khi thông báo cũ chưa đọc: thông báo được **cập nhật** thành "2 SKU…", không tạo cái mới.
3. Nhập 10 (PN xác nhận) làm tồn >5 rồi tụt lại ≤5 → cảnh báo mới.
4. Kế toán và BGĐ không nhận thông báo này.
5. Bấm thông báo → `reports.html` mở đúng tab, đúng bộ lọc, đúng mẫu; bấm "Tạo PO" ở một dòng → màn PO điền sẵn SKU + nhà cung cấp, số lượng trống; không nhập số lượng thì không lưu được.

---

## GIAI ĐOẠN 7 — Tài liệu quy trình (ĐÃ CẬP NHẬT)

File quy trình `Canifa_quy_trinh_nghiep_vu_v5_anh_canh_bao_tao_PO.md` đã được cập nhật đủ các mục 4, 5, 7.1, 8, 9 và Phụ lục A/B. Agent **không sửa lại file này**; nếu thấy code buộc phải khác quy trình thì ghi vào báo cáo cuối giai đoạn để người dùng quyết định.

---

## Phụ lục — Điểm còn chưa kiểm chứng (agent phải mở code kiểm tra trước khi làm)

1. `BE/api/auth.php`: có action `me` chưa; cách lưu mật khẩu.
2. `BE/api/resources.php`: danh sách đơn vị tính cho phép; kiểm tra mã danh mục; có chi tiết 1 danh mục chưa.
3. Endpoint nào đang cấp dữ liệu Xuất-Nhập-Tồn và Sổ kho (có thể phải thêm `reports.php`).
4. Logic xác nhận muộn/sớm trong `confirm_*` ở BE.
5. Danh sách chính xác các file/dòng FE còn nghiệp vụ cũ (grep theo từ khóa ở mục 1).
6. `create_opening_stock`: có chặn hàng Lỗi và chặn SKU đã có giao dịch xác nhận không.

**Giới hạn khi lập kế hoạch này:** môi trường của tôi không có MySQL/MariaDB nên **BE chưa được chạy thử với CSDL thật**; phần BE trong kế hoạch dựa trên đọc code. Phần FE (lỗi Báo cáo, API sai hợp đồng, chuông thông báo) đã được tái hiện bằng trình duyệt headless.
