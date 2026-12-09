# Dữ liệu demo Canifa WMS

## Thứ tự nạp
1. Giải nén source, mở ứng dụng một lần để bootstrap tạo dữ liệu nền (5 NCC, danh mục, SKU, người dùng, kệ, bộ phận).
2. Vào phpMyAdmin, chọn `canifa_wms`, import `database/demo_giao_dich_48.sql` để tạo bộ giao dịch demo đa dạng PO/PN/PX/PTH.
3. Import tiếp `database/demo_trang_thai_10.sql` để bổ sung chứng từ đang chờ duyệt, đã duyệt chờ xác nhận và bị từ chối. Một số chi tiết PTH/PX chỉ được thêm nếu CSDL có ID vật lý phù hợp.
4. Đăng xuất/đăng nhập lại hoặc tải mới trang để xem dữ liệu.

## Lưu ý
- Hai file SQL không xóa bảng/dữ liệu hiện có; có `INSERT IGNORE` để tránh tạo trùng khi chạy lại. File 48 giao dịch có thể cập nhật tồn/ID vật lý để thể hiện giao dịch đã xác nhận; chỉ chạy trên CSDL demo, không chạy trên kho đang vận hành.
- File 10 trạng thái không cộng/trừ tồn, chủ yếu tạo chứng từ thử trạng thái.
- 5 NCC demo được giữ theo dữ liệu nền; không thêm NCC thứ sáu.
- Màu trạng thái: vàng = chờ xử lý; xanh dương = đã duyệt/đang xử lý; xanh lá = hoàn tất; đỏ = từ chối/lỗi; xám = đã đóng/hủy.
- Dữ liệu demo có thể phụ thuộc số lượng SKU, ID hàng tốt/hàng lỗi đã được khởi tạo. Sau import, kiểm tra kết quả truy vấn cuối file SQL và từng màn hình.
