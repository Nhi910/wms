# Backend PHP / MySQL

Ứng dụng dùng PHP PDO và MySQL/MariaDB, chạy trực tiếp trong XAMPP. Không cần Node.js hay `npm install`.

- `bootstrap.php`: kết nối, migration không phá hủy, dữ liệu demo, session/auth helpers.
- `api/auth.php`: đăng nhập/đăng xuất bằng PHP session và password hash.
- `api/resources.php`: CRUD danh mục, SKU, NCC, bộ phận; vị trí kệ là danh mục cố định.
- `api/documents.php`: PO, PN, PX, PTH, nạp tồn đầu kỳ, chuyển trạng thái ID, inventory, logs và audit. Các xác nhận cập nhật trong transaction.
- `api/notifications.php`: đọc/đánh dấu thông báo; lưu 90 ngày.
- `database/schema.sql`: schema MySQL; không dùng `DROP TABLE`.
- `database/seed_state.json`: dữ liệu mẫu gốc; bootstrap chuẩn hóa demo SKU/tồn vật lý khi database chưa có lịch sử giao dịch.

Đơn vị tiền lưu `DECIMAL`; giá vốn bình quân tính trong backend. API kiểm tra quyền theo vai trò server-side, không dựa vào việc ẩn nút trên giao diện.
