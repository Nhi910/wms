# Quy trình nghiệp vụ hệ thống quản lý kho Canifa

- Tên dự án: Triển khai hệ thống thông tin quản lý kho
- Nhà cung cấp phần mềm: Sapo
- Khách hàng: Canifa
- Lưu ý: toàn bộ thông tin trong tài liệu là giả định, dùng để khóa cứng quy trình doanh nghiệp và làm cơ sở cho các bài tiếp theo.
- Các điểm đã được xác nhận tổng hợp ở Phụ lục A. Danh sách thay đổi so với bản trước ở Phụ lục B.

## 1. Bối cảnh và bài toán

Canifa là doanh nghiệp thời trang may mặc, mua thành phẩm từ 5 nhà cung cấp bên ngoài, lưu tại một kho chính ở Hà Đông, Hà Nội và cấp hàng cho 3 bộ phận trong doanh nghiệp. Kho quản lý 600 SKU với khoảng 18.000 đơn vị hàng tồn.

Hiện trạng: dữ liệu kho được ghi bằng sổ sách và 3 tệp Excel do Trưởng kho và Kế toán duy trì riêng, không đồng bộ. Các vấn đề đã ghi nhận:
- số liệu sổ sách thường xuyên lệch so với hàng thực tế;
- mỗi chứng từ lập thủ công mất khoảng 15 phút;
- không có cảnh báo hết hàng nên việc đặt mua phụ thuộc vào trí nhớ của Trưởng kho;
- không truy vết được người sửa số liệu.

Mục tiêu của hệ thống: tập trung dữ liệu, chuẩn hóa chứng từ và luồng duyệt, ghi mọi biến động tồn kho vào sổ kho, cảnh báo hàng sắp hết và truy vết đến từng đơn vị sản phẩm bằng ID riêng.

Chỉ tiêu sau triển khai: lập một chứng từ dưới 5 phút.

## 2. Thông tin giả định về doanh nghiệp

| Hạng mục | Giá trị giả định |
|---|---|
| Tên doanh nghiệp | Công ty Cổ phần Thời trang Canifa |
| Mã số thuế | 0109123456 |
| Trụ sở | Số 18 Nguyễn Trãi, phường Văn Quán, quận Hà Đông, Hà Nội |
| Người đại diện | Nguyễn Văn An, Tổng giám đốc |
| Điện thoại, email | 024 3355 0101, lienhe@canifa.example |
| Kho chính | Kho Hà Đông, mã KHO-HD01, Lô 7 Khu công nghiệp Hà Đông, phường Yên Nghĩa, quận Hà Đông, Hà Nội; diện tích 600 m² |
| Múi giờ | UTC+7; hệ thống và mọi thao tác hoạt động 24/7 |
| Nhà cung cấp | 5 đơn vị, mã NCC001 đến NCC005 |
| Bộ phận nhận hàng | 3 bộ phận: Kinh doanh, Marketing, QC |
| Sản phẩm | 4 danh mục mẫu ban đầu (có thể thêm danh mục), 600 SKU: Áo 220, Quần 160, Váy/Đầm 120, Phụ kiện 100 |
| Giao dịch mỗi tháng | 10 đơn mua, 20 phiếu nhập, 40 phiếu xuất, 2 phiếu trả hàng |
| Tiền tệ, ngày, thuế | VND, giữ nguyên độ chính xác giá trị, không làm tròn; ngày dd/mm/yyyy; thuế GTGT đầu vào cố định 10% (áp dụng cho PO và PTH, xem mục 6) |

Danh sách nhà cung cấp: NCC001 Xưởng may Hưng Thịnh; NCC002 Công ty TNHH May Bắc Việt; NCC003 Công ty TNHH Dệt may Đông Á; NCC004 Xưởng may An Phát; NCC005 Công ty TNHH Thời trang Minh Long.

## 3. Phạm vi

**Trong phạm vi:**
- Quản lý một kho chính; đối tượng quản lý duy nhất là thành phẩm mua từ nhà cung cấp bên ngoài, phân theo danh mục sản phẩm (4 danh mục mẫu ban đầu: Áo, Quần, Váy/Đầm, Phụ kiện; có thể thêm).
- Quản lý danh mục SKU và ID riêng cho từng đơn vị sản phẩm vật lý; theo dõi trạng thái, nguồn nhập và lịch sử biến động của từng ID.
- Đặt mua hàng (PO) từ nhà cung cấp bên ngoài, nhập hàng theo nhiều đợt cho một đơn mua (PN), trả hàng cho nhà cung cấp (PTH) và xuất kho nội bộ cho 3 bộ phận (PX).
- Báo cáo tồn kho, báo cáo xuất - nhập - tồn, sổ kho, cảnh báo tồn thấp, thông báo đẩy và nhật ký thao tác.
- Nạp dữ liệu tồn đầu kỳ phục vụ go-live.

**Ngoài phạm vi:**
- Nguyên vật liệu, vật tư phụ, bán thành phẩm; quản lý theo lô và hạn dùng.
- Hoạt động sản xuất: nhập thành phẩm từ xưởng, hoàn trả từ phân xưởng, định mức, lệnh sản xuất, giá thành.
- Nhiều kho, chi nhánh, cửa hàng, điều chuyển giữa các kho.
- Bán hàng, xuất hủy/tiêu hủy sản phẩm, thanh lý hàng tồn, thanh toán và công nợ nhà cung cấp (thực hiện ngoài hệ thống), hạch toán kế toán tổng thể.
- Vai trò hoặc quyền tùy chỉnh ngoài 3 vai trò cố định; thêm, sửa, xóa vị trí lưu kho.
- Mã vạch, quét mã vạch và tích hợp tự động với thiết bị hoặc phần mềm khác.

Xuất kho chỉ là xuất nội bộ cho Kinh doanh, Marketing, QC. Các bộ phận nhận hàng chỉ gửi yêu cầu bằng giấy tờ, ngoài hệ thống. Nhập/hoàn hàng chỉ liên quan nhà cung cấp bên ngoài. Không có vai trò Nhân viên kho trên hệ thống.

## 4. Vai trò và phân quyền

Bản triển khai mẫu có 3 tài khoản, mỗi vai trò một tài khoản.

| Tài khoản | Họ tên | Vai trò |
|---|---|---|
| truongkho01 | Trần Minh Đức | Trưởng kho |
| ketoan01 | Lê Thu Hà | Kế toán |
| bgd01 | Nguyễn Văn An | Ban giám đốc |

| Chức năng | Trưởng kho | Kế toán | Ban giám đốc |
|---|---|---|---|
| Danh mục, danh sách SKU | Thêm, sửa, nhập khẩu CSV; không xóa SKU đã phát sinh giao dịch; tải/đổi/xóa ảnh sản phẩm | Xem (kể cả ảnh) | Toàn quyền |
| Tồn kho và ID sản phẩm | Xem số lượng, trạng thái và lịch sử ID | Xem số lượng và giá trị | Toàn quyền |
| Đơn mua hàng (PO) | Lập, sửa, xóa khi chưa duyệt; Đóng đơn PO Nhận một phần | Lập, sửa, xóa khi chưa duyệt; duyệt, từ chối, hủy sau duyệt trước xác nhận | Toàn quyền |
| Phiếu nhập kho (PN) | Lập, sửa, xóa khi chưa duyệt; xác nhận nhập | Lập, sửa, xóa khi chưa duyệt; duyệt, từ chối, hủy sau duyệt trước xác nhận | Toàn quyền (gồm xác nhận nhập) |
| Phiếu xuất kho (PX) | Lập, sửa, xóa khi chưa duyệt; chọn ID, xác nhận xuất | Lập, sửa, xóa khi chưa duyệt; duyệt, từ chối, hủy sau duyệt trước xác nhận | Toàn quyền (gồm xác nhận xuất) |
| Phiếu trả hàng (PTH) | Lập, sửa, xóa khi chưa duyệt; chọn ID, xác nhận trả hàng | Lập, sửa, xóa khi chưa duyệt; duyệt, từ chối, hủy sau duyệt trước xác nhận | Toàn quyền (gồm xác nhận trả) |
| Báo cáo | Số lượng | Số lượng và giá trị | Toàn bộ |
| Nhà cung cấp | Xem | Quản lý | Toàn quyền |
| Doanh nghiệp | Xem | Cập nhật | Toàn quyền |
| Quản lý nhân viên | Không | Không | Toàn quyền |
| Nhật ký thao tác | Không | Không | Xem |
| Vị trí lưu kho | Xem | Xem | Xem |

**Quy tắc:**
- **Lập, sửa, xóa chứng từ khi chưa duyệt:** cả 3 vai trò đều được thực hiện (chứng từ ở trạng thái Chờ duyệt). Xóa chứng từ được ghi nhật ký và là **xóa mềm** (xem “Nguyên tắc xóa mềm” cuối mục 6).
- **Duyệt/từ chối:** chỉ Kế toán và Ban giám đốc, quyền tương đương; chỉ cần một trong hai người thao tác là đủ. Người thao tác trước có hiệu lực; người sau thấy trạng thái mới và không thao tác lại được. Trưởng kho không duyệt. Duyệt luôn là duyệt toàn bộ chứng từ, không duyệt từng phần.
- **Xác nhận thực hiện (nhập kho, xuất kho, trả hàng) và Đóng đơn:** do Trưởng kho hoặc Ban giám đốc thực hiện. Kế toán không xác nhận thực hiện.
- **Ban giám đốc có toàn quyền hệ thống**, gồm cả lập, duyệt, xác nhận, hủy. Kế toán và Ban giám đốc được duyệt chứng từ do chính mình lập; nhật ký ghi riêng từng thao tác lập và duyệt.
- **Hủy:** Kế toán hoặc Ban giám đốc được hủy chứng từ đã duyệt nhưng chưa được xác nhận thực hiện. Khi hủy phải nhập lý do; chứng từ và lịch sử vẫn được giữ.
- Hệ thống không có chức năng "Đề nghị hủy". Nếu cần hủy, Trưởng kho liên hệ Kế toán bên ngoài hệ thống; Kế toán hoặc Ban giám đốc thao tác hủy trên hệ thống.
- Từ chối bắt buộc nhập lý do. Hủy chứng từ không phải là hủy/tiêu hủy sản phẩm; hệ thống không có quy trình hủy sản phẩm.

## 5. Dữ liệu nền

**Doanh nghiệp:** một hồ sơ duy nhất gồm tên, mã số thuế, trụ sở, người đại diện, điện thoại, email và thông tin kho chính. Kế toán hoặc Ban giám đốc được cập nhật thông tin hồ sơ doanh nghiệp. Các quy tắc dùng chung được cố định gồm tiền tệ VND, định dạng ngày dd/mm/yyyy, thuế GTGT đầu vào 10% và ngưỡng cảnh báo tồn khả dụng 5 đơn vị; không cấu hình ngưỡng riêng theo SKU và không cho sửa mức thuế 10% trong hệ thống.

**Nhà cung cấp:** mã, tên, người liên hệ, điện thoại, email, địa chỉ, mã số thuế. Chỉ là nhà cung cấp thành phẩm bên ngoài. Nhà cung cấp đã phát sinh chứng từ không xóa được, chỉ chuyển sang Không sử dụng/Ngừng hợp tác và không chọn được trên đơn mua mới.

**Vị trí lưu kho:** cấu hình sẵn theo 2 cấp Khu → Kệ, không thêm, sửa, xóa. Hệ thống theo dõi vị trí hiện tại của từng ID sản phẩm; tồn tổng hợp vẫn được xem theo SKU.

| Khu | Nội dung | Kệ |
|---|---|---|
| A | Áo | A01 đến A06 |
| B | Quần | B01 đến B05 |
| C | Váy/Đầm | C01 đến C04 |
| D | Phụ kiện | D01 đến D05 |
| E | Hàng lỗi chờ xuất trả nhà cung cấp | E01 |

- Khu A đến D xếp theo 4 danh mục mẫu ban đầu, hệ thống không ràng buộc (danh mục thêm mới được xếp vào kệ bất kỳ trong Khu A đến D). Mỗi SKU có một **kệ chính** trong Khu A đến D do người dùng quản lý thủ công; từng ID lưu vị trí thực tế hiện tại. Kệ chính chỉ là vị trí mặc định/tham chiếu, không tự thay đổi theo các lần nhập hàng.
- Khi lập PN, vị trí được xác định theo tình trạng thực nhận. Hàng Đạt chuẩn được xếp tại khu A–D; hàng Lỗi được xếp tại E01. Nếu cùng một SKU có cả hàng Đạt chuẩn và hàng Lỗi, lập thành **2 dòng riêng** để xác định đúng vị trí cho từng nhóm hàng. Nếu cùng SKU và cùng tình trạng chất lượng được xếp tại nhiều kệ, có thể tách thành nhiều dòng theo kệ thực tế. Việc xác nhận PN không tự động thay đổi kệ chính của SKU. Kệ chính do người dùng quản lý thủ công; vị trí thực tế của từng ID được ghi nhận riêng theo kệ đã chọn khi nhập hoặc khi đổi trạng thái ID.
- Khu E chỉ chứa hàng Lỗi chờ xuất trả nhà cung cấp. Không có trạng thái "Chờ quyết định". Hàng ở Khu E không được xuất nội bộ và không thuộc tồn khả dụng.
- Hàng đã nhận thực tế nhưng PN chưa được duyệt/xác nhận phải để tại khu vực tiếp nhận tạm ngoài hệ thống, chưa đưa vào khu A–D hoặc E01 và chưa được coi là tồn kho hệ thống. Nếu PN bị từ chối do sai thông tin chứng từ nhưng hàng vẫn được chấp nhận, giữ hàng tại khu tiếp nhận tạm, giữ PN bị từ chối ở trạng thái kết thúc và lập PN mới sau khi sửa dữ liệu; không tạo ID hoặc ghi nhận tăng tồn cho đến khi PN mới được xác nhận. Nếu hàng không được chấp nhận hoặc cần bàn giao lại cho nhà cung cấp, lập biên bản bàn giao/trả hàng ngoài hệ thống; không tạo ID hoặc ghi nhận tăng tồn.

**Danh mục sản phẩm:** mã đúng 2 chữ cái và tên; có đơn vị tính, mô tả, ngày tạo, người tạo và trạng thái. Hệ thống khởi tạo sẵn 4 danh mục mẫu (AO Áo, QU Quần, VD Váy/Đầm, PK Phụ kiện) và **vẫn cho phép thêm danh mục mới**. Trưởng kho và Ban giám đốc thêm, sửa, đổi trạng thái và xóa; Kế toán chỉ xem; mọi thao tác ghi nhật ký. Trạng thái danh mục: **Hoạt động / Ngưng hoạt động**. **Xóa:** chỉ khi danh mục chưa có SKU nào (kể cả SKU Không sử dụng). **Ngưng hoạt động:** chỉ khi mọi SKU trong danh mục đều đã Không sử dụng (tức đã hết tồn và không còn chứng từ đang xử lý theo quy tắc ngừng SKU); hệ thống không tự ngừng hàng loạt SKU. Danh mục Ngưng hoạt động không tạo được SKU mới (kể cả nhập CSV) và không hiện trong danh sách chọn, nhưng SKU cũ, lịch sử, sổ kho và báo cáo vẫn hiển thị; có thể bật lại Hoạt động. **Sửa:** mã danh mục khóa ngay khi có SKU đầu tiên (vì mã nằm trong SKU); đơn vị tính khóa khi đã có SKU; tên và mô tả luôn sửa được. Khi thao tác bị chặn, hệ thống nêu rõ lý do (ví dụ còn bao nhiêu SKU đang Sử dụng). Xóa danh mục là xóa mềm (xem “Nguyên tắc xóa mềm” mục 6). Khi chọn xem một danh mục, màn hình hiển thị **thông tin danh mục** (mã, tên, đơn vị tính, mô tả, ngày tạo, người tạo, trạng thái) cùng số liệu tổng hợp (số mẫu, số SKU, tổng tồn khả dụng, số SKU sắp hết/hết hàng) và **danh sách sản phẩm thuộc danh mục** đó.

**Danh sách SKU:** SKU (= mẫu + màu + size), tên sản phẩm/mẫu, danh mục, đơn vị tính (Cái), size, màu, mô tả, kệ chính, ảnh và trạng thái SKU (Sử dụng/Không sử dụng). Không có trường ngưỡng tồn theo SKU vì ngưỡng cố định 5.

**Ảnh sản phẩm:** ảnh gắn theo **mẫu + màu** (các size cùng màu dùng chung một ảnh), tương tự cách Shopee Seller gắn ảnh cho nhóm phân loại đầu tiên. Mỗi mẫu có thể có thêm một **ảnh đại diện mẫu** làm ảnh dự phòng khi màu chưa có ảnh; nếu cả hai chưa có thì hiển thị ảnh mặc định. Chỉ nhận ảnh JPG/PNG/WEBP, tối đa 2MB. Trưởng kho và Ban giám đốc được tải lên, thay, xóa ảnh; Kế toán chỉ xem. Mọi thao tác ảnh được ghi nhật ký.
- SKU gồm 4 phần ngăn bằng dấu gạch ngang: mã danh mục, mã mẫu 4 số, mã màu 2 chữ (DE, TR, XA, DO, VA, HO, XM, NA), size (S, M, L, XL, XXL, FREE).
- **Sửa thông tin SKU:** Trưởng kho và Ban giám đốc được sửa **kệ chính, màu và size** của SKU kể cả khi đã phát sinh giao dịch (tên, mô tả, ảnh cũng sửa được); mọi thay đổi ghi nhật ký (giá trị cũ → mới, người sửa, thời điểm). **Mã SKU là định danh cố định, không tự đổi** khi sửa màu/size, nên phần màu/size trong mã có thể khác thuộc tính hiện tại; hệ thống luôn hiển thị và lọc theo thuộc tính hiện tại. Không được sửa thành bộ (mẫu, màu, size) trùng với SKU khác. Ảnh theo mẫu + màu được tra theo màu hiện tại của SKU. Mã danh mục và mã mẫu không sửa được sau khi đã có SKU.
- **Nguyên tắc thay đổi dữ liệu gốc:** thay đổi có hiệu lực từ thời điểm sửa. Chứng từ lưu bản chụp thông tin hiển thị (mã/tên/màu/size SKU, tên nhà cung cấp) tại thời điểm lập; ở Chờ duyệt, khi sửa chứng từ thì bản chụp được cập nhật, từ khi Đã duyệt bản chụp bị khóa và không đổi theo dữ liệu gốc. Sổ kho giữ thông tin tại thời điểm giao dịch; các báo cáo tổng hợp gom nhóm theo thông tin hiện tại. Kệ thực tế từng ID, đơn giá và số lượng trên chứng từ không đổi theo thay đổi này.
- Cần tạo SKU trong danh mục trước khi lập đơn mua; đơn mua chỉ chọn SKU đã tồn tại và đang Sử dụng.
- SKU đã phát sinh chứng từ không xóa được. Chỉ được chuyển sang Không sử dụng khi tổng số ID còn trong kho bằng 0 (bao gồm cả ID Đạt chuẩn và Lỗi) và không còn PO, PN, PX hoặc PTH liên quan đang chờ xử lý. Nếu còn hàng hoặc chứng từ đang xử lý, phải hoàn tất nghiệp vụ liên quan trước. SKU Không sử dụng vẫn giữ lịch sử nhưng không được chọn cho giao dịch mới.

**ID sản phẩm:** mã tự sinh, mỗi đơn vị hàng vật lý có một ID duy nhất, độc lập với SKU.
- ID gắn với SKU, đơn mua nguồn (nếu có), phiếu nhập nguồn (nếu có), ngày xác nhận nhập, vị trí hiện tại, trạng thái và lịch sử thay đổi. Với ID Đã xuất hoặc Đã hoàn trả, vị trí hiện tại hiển thị là “Ngoài kho”; vị trí cuối cùng trong kho được giữ trong lịch sử. ID tồn đầu kỳ không có PO/PN nguồn và được nhận diện bằng nguồn “Tồn đầu kỳ go-live”. Khi lập PX/PTH, người dùng có thể tìm kiếm ID và chọn nhiều ID trong danh sách; hệ thống vẫn kiểm tra trạng thái và tính hợp lệ của từng ID trước khi xác nhận.
- Không tạo ID khi mới lập hoặc duyệt PO/PN; ID được sinh khi phần hàng tương ứng được xác nhận nhập thành công, hoặc khi nạp tồn đầu kỳ go-live.
- ID không bị xóa khi sản phẩm đã xuất hoặc trả nhà cung cấp.
- ID chỉ phục vụ truy vết trong hệ thống; hệ thống không lưu mã vạch và không hỗ trợ quét mã.

**Trạng thái ID sản phẩm:**

| Trạng thái | Ý nghĩa |
|---|---|
| Đạt chuẩn | Được tính vào tồn khả dụng nếu đang ở kho (Khu A đến D) |
| Lỗi | Không được xuất nội bộ; nằm ở Khu E (E01); chờ trả nhà cung cấp bằng PTH |
| Đã xuất | Đã bàn giao nội bộ |
| Đã hoàn trả | Đã trả nhà cung cấp |

Không có trạng thái Đã hủy và không có quy trình hủy/tiêu hủy sản phẩm.

**Đổi trạng thái ID sau khi nhập kho:** chỉ cho phép chuyển giữa Đạt chuẩn và Lỗi khi ID vẫn đang ở trong kho. Chuyển Đạt chuẩn → Lỗi phải nhập lý do, tự chuyển vị trí sang E01 và loại ID khỏi tồn khả dụng. Chuyển Lỗi → Đạt chuẩn chỉ được thực hiện sau khi kiểm tra lại, phải nhập lý do và chọn kệ đích hợp lệ trong khu A–D; hệ thống mặc định kệ chính của SKU để người dùng xác nhận hoặc chọn kệ khác. ID được tính lại vào tồn khả dụng sau khi xác nhận thay đổi. Việc đổi trạng thái không làm thay đổi tổng số ID vật lý đang có trong kho hoặc tổng giá trị tồn; hệ thống cập nhật phân loại Đạt chuẩn/Lỗi, tồn khả dụng, vị trí và báo cáo liên quan. Thao tác này được ghi thành sự kiện “Chuyển trạng thái ID” trong sổ kho/nhật ký, không tính là nhập hoặc xuất hàng; tổng số lượng nhập, xuất không thay đổi. ID Đã xuất hoặc Đã hoàn trả không được đổi trạng thái trực tiếp. Mọi lần đổi trạng thái phải ghi nhật ký gồm người thực hiện, thời điểm, ID, trạng thái và vị trí trước/sau, lý do; không sửa chứng từ đã xác nhận.

**Nhập khẩu từ CSV:** thực hiện theo template cố định, thứ tự danh mục trước, danh sách SKU sau; tối đa 500 dòng mỗi lần. Hệ thống kiểm tra và báo lỗi từng dòng, hiển thị bản xem trước. Dòng hợp lệ được lưu; dòng lỗi (thiếu trường bắt buộc, SKU trùng, mã danh mục hoặc kệ không tồn tại, sai định dạng) được tách riêng kèm số dòng và lý do để sửa và nhập lại. Không hỗ trợ đọc trực tiếp tệp `.xlsx`. Mỗi lần nhập được ghi nhật ký.

**Quy tắc nhập CSV tồn đầu kỳ:** trong cùng đợt go-live có thể thực hiện nhiều lần nhập để xử lý các dòng lỗi, nhưng chỉ được nhập lại các dòng chưa thành công; không nhập lại các dòng đã được lưu và đã sinh ID. Trước khi gửi tệp, người dùng chỉnh sửa dữ liệu trên tệp CSV nguồn. Sau khi một dòng đã được lưu thành công, không được sửa trực tiếp hoặc nạp đè dòng đó; nếu phát hiện sai lệch sau khi lưu, áp dụng giới hạn xử lý sai sót tại mục 11.

## 6. Quy tắc chung

**Tồn kho:** tổng hợp theo SKU và theo từng ID.
- Tồn khả dụng là số ID trạng thái Đạt chuẩn đang ở kho, có thể xuất.
- ID trạng thái Lỗi và hàng ở Khu E không thuộc tồn khả dụng, không được xuất nội bộ và được theo dõi riêng để trả nhà cung cấp.
- Sổ kho và báo cáo phản ánh cả hàng Đạt chuẩn và hàng không đạt chuẩn (Lỗi), không chỉ tồn khả dụng.
- Hệ thống không tự điều chỉnh tồn.

**Khung giờ:** hệ thống truy cập và thao tác 24/7. Mọi thao tác (lập, sửa, xóa, duyệt, từ chối, hủy, xác nhận nhập kho, xuất kho, trả hàng, Đóng đơn) không giới hạn giờ hay ngày trong tuần; không có mốc thời gian chốt số liệu.

**Trạng thái chứng từ:**

| Chứng từ | Trạng thái |
|---|---|
| Đơn mua hàng (PO) | Chờ duyệt, Đã duyệt, Nhận một phần, Hoàn thành, Từ chối, Đã hủy, Đã đóng |
| Phiếu nhập kho (PN) | Chờ duyệt, Đã duyệt, Từ chối, Đã nhập, Đã hủy |
| Phiếu xuất kho (PX) | Chờ duyệt, Đã duyệt, Đã xuất, Từ chối, Đã hủy |
| Phiếu trả hàng (PTH) | Chờ duyệt, Đã duyệt, Đã trả hàng, Từ chối, Đã hủy |

**Quy tắc trạng thái và ghi nhận dùng chung:**
- Chờ duyệt: được sửa hoặc xóa; xóa được ghi nhật ký.
- Đã duyệt: không được sửa. Có thể xác nhận nghiệp vụ hoặc hủy trước xác nhận theo quyền và điều kiện của từng chứng từ.
- Từ chối hoặc Đã hủy: là trạng thái kết thúc; không sửa, duyệt lại hoặc xác nhận lại. Nếu cần tiếp tục nghiệp vụ, lập chứng từ mới khi đủ điều kiện.
- Đã nhập, Đã xuất, Đã trả hàng, Hoàn thành và Đã đóng là trạng thái kết thúc theo từng loại chứng từ; không sửa, xóa, hủy hoặc xác nhận lại.
- Chỉ xác nhận PN mới tạo ID và tăng tồn; chỉ xác nhận PX/PTH mới chuyển ID ra khỏi kho và giảm tồn. Lập hoặc duyệt chứng từ không làm thay đổi tồn.
- Trước khi xác nhận PX/PTH, hệ thống kiểm tra lại toàn bộ ID và điều kiện chứng từ. Với PX, kiểm tra SKU, trạng thái Đạt chuẩn, vị trí hợp lệ và ID chưa xuất/trả trước đó. Với PTH, kiểm tra ID tồn tại và đúng SKU; đang ở trạng thái Lỗi tại E01; có PN nguồn hợp lệ; PN nguồn thuộc nhà cung cấp được chọn trên PTH; ID chưa Đã xuất/Đã hoàn trả, chưa được trả trước đó và chưa nằm trong PTH khác đang Chờ duyệt/Đã duyệt; đồng thời số lượng/ID trả không vượt lượng thực nhận còn được phép trả theo PN nguồn. Một PTH có thể tham chiếu nhiều PN nhưng tất cả PN phải thuộc cùng một nhà cung cấp. Nếu có bất kỳ ID hoặc điều kiện nào không hợp lệ, không xác nhận một phần; hiển thị chi tiết ID/lý do lỗi để người dùng xử lý rồi xác nhận lại toàn bộ chứng từ.

- **Từ chối** là quyết định của người duyệt, bắt buộc có lý do; chứng từ bị từ chối không đổi thành Đã hủy.
- **Đã hủy** là trạng thái của chứng từ (PO/PN/PX/PTH) do Kế toán hoặc Ban giám đốc hủy sau khi đã duyệt nhưng trước khi được xác nhận thực hiện. Không nhầm với Đã đóng của PO; không có trạng thái "hủy hàng".
- Chứng từ ở **Chờ duyệt** không dùng hủy: người dùng sửa hoặc xóa được (xem mục dưới).
- Sau khi chứng từ được xác nhận ở bước cuối, không được từ chối, sửa, xóa, hủy hoặc thao tác lại trên chính chứng từ đó; giao dịch gốc luôn được giữ. Các nghiệp vụ phát sinh sau đó, như đổi trạng thái ID còn trong kho, phải thực hiện bằng chức năng riêng và ghi nhật ký, không sửa ngược chứng từ đã xác nhận.
- PO Nhận một phần không hủy; nếu nhà cung cấp không giao phần còn lại thì dùng Đóng đơn. PO Hoàn thành không hủy, không đóng.

**Lập, sửa, xóa chứng từ:**
- Khi chứng từ chưa duyệt (Chờ duyệt), mọi người dùng đều được lập, sửa và xóa. Việc sửa và xóa được ghi nhật ký.
- Sau khi duyệt, không cho phép sửa nội dung chứng từ, kể cả khi chưa xác nhận. Nếu cần thay đổi, Kế toán hoặc Ban giám đốc hủy chứng từ đã duyệt nhưng chưa xác nhận (bắt buộc nhập lý do), sau đó người dùng lập chứng từ mới.
- Sau khi xác nhận ở bước cuối, không cho phép từ chối, sửa, xóa, hủy hoặc thao tác lại trên chứng từ.

**Duyệt:** mọi chứng từ (PO, PN, PX, PTH) chỉ duyệt hoặc từ chối toàn bộ. Không có duyệt từng phần, không tách chứng từ con.

**Ngày dự kiến và thời điểm xác nhận thực tế:**
- Các nghiệp vụ nhập, xuất và trả đều có **ngày dự kiến**: PN có ngày dự kiến nhập; PX có ngày dự kiến xuất; PTH có ngày dự kiến trả. PO giữ ngày giao dự kiến.
- Khi xác nhận nhập kho, xuất kho hoặc trả hàng, hệ thống tự ghi nhận ngày và thời điểm thực tế theo thời gian hệ thống (múi giờ UTC+7). Người dùng không được tự chọn, sửa lùi ngày hoặc thay bằng ngày dự kiến/ngày khác. Ngày xác nhận trên chứng từ và báo cáo chính là ngày thực tế hệ thống ghi nhận.
- Nếu ngày xác nhận thực tế sớm hơn ngày dự kiến, hiển thị cảnh báo "Bạn đang xác nhận sớm so với ngày dự kiến" nhưng vẫn cho phép xác nhận; không đổi ngày ghi nhận sang ngày dự kiến.
- Nếu ngày lịch của thời điểm xác nhận thực tế muộn hơn ngày dự kiến, **bắt buộc nhập lý do xác nhận muộn**. Xác nhận trong đúng ngày dự kiến không tính là muộn. Lý do được lưu trên chứng từ và nhật ký. Không cho phép nhập ngày quá khứ hoặc điều chỉnh ngày xác nhận để né quy tắc xác nhận muộn.
- Chi tiết chứng từ hiển thị ngày tạo, thời điểm duyệt, ngày dự kiến, ngày xác nhận thực tế, thời điểm xác nhận thực tế và lý do xác nhận muộn (nếu có). Báo cáo dùng ngày xác nhận thực tế; nhật ký lưu thời điểm thực tế đầy đủ.

**Giá vốn và thuế GTGT:**

| Chứng từ / dữ liệu | Thuế GTGT đầu vào 10% |
|---|---|
| PO | Có: tổng tiền đơn = tổng thành tiền chưa thuế + thuế 10% |
| PN | Không: hiển thị đơn giá và giá trị chưa thuế (lấy từ PO) |
| PX | Không: giá trị xuất theo giá vốn bình quân chưa thuế |
| PTH | Có: tổng tiền trả = thành tiền chưa thuế (đơn giá từ PN nguồn) + thuế 10% |
| Sổ kho, báo cáo | Không thuế: dùng giá trị gốc (giá chưa thuế) |

- Giá vốn bình quân gia quyền theo SKU, tính trên giá chưa thuế; mỗi dòng sổ kho lưu giá vốn tại thời điểm phát sinh. Nhập kho ghi nhận theo đơn giá mua gốc chưa thuế từ PO/PN; xuất kho ghi giảm theo giá vốn bình quân gia quyền tại thời điểm xuất; trả hàng ghi giảm sổ kho theo giá vốn bình quân gia quyền tại thời điểm trả. Giá trị yêu cầu trả nhà cung cấp trên PTH vẫn lấy đơn giá mua gốc từ PN nguồn tương ứng của từng ID và cộng thuế GTGT 10%. Đổi trạng thái Đạt chuẩn/Lỗi không làm thay đổi tổng giá trị tồn; giá vốn của ID được giữ nguyên. Không làm tròn giá trị.
- Hệ thống chỉ cung cấp giá trị tham chiếu, không thay thế phần mềm kế toán.

**Mã chứng từ:** tiền tố PO (Đơn mua hàng), PN (Phiếu nhập kho), PX (Phiếu xuất kho), PTH (Phiếu trả hàng), tiếp theo là ngày yyyymmdd và số thứ tự 3 chữ số trong ngày.

**Nguyên tắc xóa mềm:** **tất cả** thao tác xóa trên hệ thống, không có ngoại lệ (ví dụ xóa chứng từ Chờ duyệt, xóa danh mục, xóa SKU chưa phát sinh giao dịch, xóa ảnh sản phẩm, và mọi thao tác xóa khác kể cả xóa dòng chi tiết, thông báo hoặc dữ liệu đã nhập khẩu), chỉ là **xóa mềm**: bản ghi vẫn nằm trong CSDL kèm thời điểm xóa và người xóa, chỉ bị ẩn khỏi màn hình, danh sách chọn và báo cáo. Bản ghi bị xóa mềm không còn làm đổi tồn kho hay giữ chỗ: ID đã chọn trong chứng từ bị xóa được giải phóng. Mã/số chứng từ, mã danh mục và mã SKU đã dùng không được cấp lại. Nhật ký thao tác luôn lưu lại việc xóa. Người dùng không có chức năng khôi phục bản ghi đã xóa trên giao diện; việc khôi phục nếu cần do quản trị CSDL thực hiện.

**Nhật ký thao tác:** mọi thao tác lập, sửa, xóa, duyệt, từ chối, xác nhận, hủy chứng từ, đóng đơn, nhập khẩu và thay đổi thiết lập được ghi lại gồm người thực hiện, vai trò, thời điểm, hành động, mã chứng từ/SKU/ID liên quan, trạng thái trước và sau, lý do. Nhật ký lưu tối thiểu 5 năm, không sửa, không xóa; chỉ Ban giám đốc xem, lọc được theo thời gian, người và chứng từ.

## 7. Nghiệp vụ

### 7.1. Tồn kho và cảnh báo

Tồn kho hiển thị tổng hợp theo SKU, có thể mở chi tiết từng ID để xem trạng thái, vị trí hiện tại, PO/PN nguồn và lịch sử. Kế toán và Ban giám đốc xem thêm giá trị tồn; Trưởng kho chỉ xem số lượng.

Cảnh báo tồn thấp áp dụng cho SKU đang Sử dụng khi tồn khả dụng nhỏ hơn hoặc bằng 5 đơn vị (ngưỡng cố định); ID trạng thái Lỗi và hàng ở Khu E không tính vào tồn khả dụng. Cảnh báo trên màn hình tồn kho luôn hiển thị khi điều kiện này đúng, kể cả SKU mới có tồn bằng 0 hoặc SKU nằm dưới ngưỡng ngay sau khi nạp tồn đầu kỳ. Hệ thống gửi thông báo đẩy một lần khi SKU mới được tạo với tồn bằng 0, khi nạp tồn đầu kỳ khiến SKU có tồn khả dụng ≤ 5 (trừ trường hợp đã gửi thông báo khi tạo SKU và SKU chưa từng tăng lên trên 5), hoặc khi giao dịch đã xác nhận làm tồn giảm từ trên 5 xuống ≤ 5. Không gửi lặp lại cho mỗi giao dịch khi SKU vẫn ≤ 5; nếu tồn tăng lên trên 5 rồi giảm xuống ≤ 5 lần nữa thì gửi thông báo mới. Cảnh báo được tính **theo từng SKU** (từng size, từng màu), nhưng thông báo đẩy được **gộp theo mẫu** và chỉ gửi cho Trưởng kho, ví dụ “Áo polo Basic: 3 SKU sắp hết/hết hàng”; nếu thông báo chưa đọc của cùng mẫu đang tồn tại thì cập nhật nội dung thay vì tạo thêm. Khi mở thông báo, hệ thống chuyển sang **Báo cáo tồn kho** đã lọc sẵn theo mẫu và nhóm sắp hết/hết hàng, hiển thị cụ thể từng SKU. Thông báo chỉ mang tính thông tin, không tự tạo PO và không gợi ý số lượng. Tại dòng SKU trong báo cáo, người dùng bấm **“Tạo PO”** để mở màn hình lập PO có điền sẵn SKU, nhà cung cấp của PN đã xác nhận gần nhất (để trống nếu các SKU được chọn khác nhà cung cấp) và đơn giá gần nhất (được sửa); **số lượng để trống và bắt buộc nhập**. SKU Không sử dụng vẫn hiển thị tồn và lịch sử nhưng không phát sinh thông báo tạo PO và không được chọn cho giao dịch mới.

### 7.2. Đặt mua hàng

1. Người dùng lập PO gồm nhà cung cấp, ngày đặt, ngày giao dự kiến, danh sách SKU đang Sử dụng, số lượng đặt, đơn giá chưa thuế và ghi chú. Hệ thống không cho nhập SKU tự do trên PO. Tổng tiền đơn bằng tổng thành tiền cộng thuế GTGT đầu vào 10%.
2. PO mới ở trạng thái Chờ duyệt và chưa làm đổi tồn kho. Kế toán hoặc Ban giám đốc duyệt hoặc từ chối toàn đơn; PO Đã duyệt là căn cứ tạo một hoặc nhiều PN.
3. **PO là cam kết mua tổng; mỗi PN là một đợt nhận thực tế và là chứng từ riêng.** Hệ thống không tạo "phiếu nhập tổng". Mỗi PO chỉ được có một PN chưa xác nhận tại một thời điểm; phải xử lý PN hiện tại trước khi lập PN tiếp theo.
4. Khi mở chi tiết một PO, hệ thống hiển thị phần tổng hợp nhập hàng: số lượng đặt, tổng số lượng đã nhận (Đạt chuẩn + Lỗi), số lượng còn lại và danh sách các PN/đợt nhập (mã phiếu, ngày, trạng thái, số lượng từng đợt). Người dùng mở từng PN từ danh sách này hoặc tạo PN mới nếu PO còn đủ điều kiện và chưa có PN chưa xác nhận. Phần tổng hợp chỉ là màn hình theo dõi, không phải chứng từ và không có thao tác duyệt/xác nhận riêng.
5. Tổng lượng nhận của từng SKU = tổng hàng Đạt chuẩn + hàng Lỗi đã xác nhận ở tất cả PN của PO. Chỉ tính số lượng của PN đã xác nhận thành công; PN Chờ duyệt, Đã duyệt nhưng chưa xác nhận, bị từ chối hoặc đã hủy không được tính là đã nhận.
   - PO chỉ chuyển **Hoàn thành khi từng SKU trong PO đều đã nhận đủ số lượng đặt**, kể cả khi một phần hoặc toàn bộ hàng nhận của SKU là hàng Lỗi.
   - Nếu đã nhận ít nhất một phần hàng nhưng còn thiếu số lượng của bất kỳ SKU nào, PO ở **Nhận một phần** và có thể tiếp tục nhận các đợt sau hoặc Đóng đơn.
   - Nếu chưa có PN nào được xác nhận, PO vẫn ở **Đã duyệt**.
6. **Đóng đơn:**
   - Chỉ áp dụng cho PO ở trạng thái Nhận một phần khi nhà cung cấp sẽ không giao phần còn lại.
   - Trưởng kho hoặc Ban giám đốc đóng PO và ghi lý do; hệ thống lưu người đóng, thời điểm đóng; PO chuyển **Đã đóng**, chấm dứt việc tạo PN mới từ PO đó.
   - Đóng đơn chỉ kết thúc phần số lượng còn chờ; không phải đóng/hủy PN. PN vẫn ghi nhận lượng thực nhận và giữ lịch sử riêng. Không "đóng PN" để xử lý phần thiếu.
   - Đóng đơn không đồng nghĩa Hoàn thành và không xóa lịch sử. Không có chức năng "Đề nghị đóng đơn".
7. **Hủy PO:** Kế toán hoặc Ban giám đốc chỉ được hủy PO ở trạng thái Đã duyệt khi chưa có PN nào được xác nhận và không còn PN đang xử lý. PN Chờ duyệt phải được xóa; PN Đã duyệt nhưng chưa xác nhận phải được hủy trước; PN bị từ chối hoặc đã hủy là trạng thái kết thúc và không chặn việc hủy PO. Nếu PO đã có ít nhất một PN xác nhận thì không được hủy; tiếp tục nhận hoặc Đóng đơn theo điều kiện áp dụng. PO Hoàn thành không hủy, không đóng.
8. **Hàng lỗi và giao bù:** ví dụ PO 100; PN xác nhận 80 Đạt chuẩn + 20 Lỗi → tổng nhận 100, PO Hoàn thành. 20 hàng lỗi được trả bằng PTH, tồn hàng lỗi giảm. Hàng giao bù phải lập PO mới 20 và nhập bằng PN mới.

### 7.3. Nhập hàng

PN là chứng từ ghi nhận một đợt hàng đã nhận thực tế từ nhà cung cấp; bước "Xác nhận nhập kho" là bước hoàn tất của PN.

1. Module Nhập hàng hiển thị danh sách từng PN; mỗi PN tương ứng một đợt giao/nhận thực tế, có mã chứng từ, trạng thái, lịch sử duyệt và xác nhận riêng. Có thể tìm theo mã PN, mã PO hoặc nhà cung cấp; lọc theo ngày, trạng thái, nhà cung cấp. Các cột chính: mã PN, PO nguồn, nhà cung cấp, ngày dự kiến nhập, Ngày xác nhận (nếu đã xác nhận), tổng số lượng, số lượng Đạt chuẩn, số lượng Lỗi, trạng thái. Chi tiết PN gồm SKU, số lượng Đạt chuẩn/Lỗi, vị trí lưu kho, các ID được sinh sau xác nhận và lịch sử thao tác.
2. Chỉ PO ở trạng thái Đã duyệt hoặc Nhận một phần (chưa Đóng đơn/Hoàn thành) mới được chọn để lập PN. Mỗi PO chỉ được có một PN chưa xác nhận tại một thời điểm. Người dùng lập PN liên kết PO, nhà cung cấp, ngày dự kiến nhập, SKU, số lượng thực nhận chia thành Đạt chuẩn và Lỗi, đơn giá chưa thuế lấy từ PO, vị trí lưu kho và ghi chú. Nếu một SKU có cả hàng Đạt chuẩn và Lỗi, tách thành 2 dòng: dòng Đạt chuẩn xếp tại khu A–D, dòng Lỗi xếp tại E01. PN không tính thuế GTGT.
3. **Không cho lượng PN vượt số lượng PO còn lại.** Hệ thống chặn nhập vượt số đặt. PN chưa xác nhận không làm tăng tồn và chưa tạo ID. Chỉ PN ở trạng thái Chờ duyệt hoặc Đã duyệt mới được tính là PN đang xử lý và chặn việc lập PN tiếp theo cho cùng PO. PN bị từ chối, đã hủy hoặc đã nhập là trạng thái kết thúc, không tính là PN đang xử lý. Nếu PN bị từ chối nhưng hàng vẫn đang ở khu tiếp nhận tạm, người dùng phải sửa dữ liệu và lập PN mới; hàng vẫn chưa có ID và chưa được tính vào tồn cho đến khi PN mới được xác nhận thành công.
4. Kế toán hoặc Ban giám đốc duyệt toàn bộ hoặc từ chối PN (không duyệt từng phần).
5. Sau khi duyệt, Trưởng kho hoặc Ban giám đốc đối chiếu hàng thực tế và bấm "Xác nhận nhập kho". Hệ thống tự ghi ngày, giờ xác nhận thực tế; nếu thời điểm xác nhận thực tế muộn hơn ngày dự kiến thì bắt buộc nhập lý do. Khi xác nhận thành công:
   - hệ thống sinh ID riêng cho từng đơn vị hàng đã nhận; mỗi ID liên kết với SKU, PN, PO, vị trí và trạng thái;
   - ID Đạt chuẩn xếp tại khu A–D và vào tồn khả dụng; ID Lỗi mang trạng thái Lỗi, đặt tại E01, không được xuất nội bộ;
   - giữ nguyên kệ chính của SKU; vị trí thực tế được lưu riêng trên từng ID theo kệ đã xác nhận;
   - ghi sổ kho theo ngày xác nhận thực tế của hệ thống và cập nhật giá vốn.
   Việc duyệt chứng từ không tự làm tăng tồn; biến động chỉ ghi nhận một lần tại xác nhận nhập kho.
6. **Hàng lỗi ở Khu E (E01)** không tính vào tồn khả dụng nhưng vẫn có ID để truy vết. Người dùng lập PTH tham chiếu một hoặc nhiều PN nguồn cùng nhà cung cấp và các ID cụ thể để trả nhà cung cấp; không có chức năng hủy/tiêu hủy sản phẩm. ID hàng lỗi giữ trạng thái Lỗi cho đến khi trả thành công, sau đó chuyển Đã hoàn trả. PTH chỉ áp dụng cho ID có PN nguồn hợp lệ. ID được tạo từ tồn đầu kỳ go-live không có PN nguồn; nếu cần trả nhà cung cấp, xử lý bằng biên bản ngoài hệ thống, không tạo PTH trong hệ thống.

Giới hạn xử lý sai sót sau xác nhận xem mục 11.

### 7.4. Xuất kho nội bộ

1. Người dùng (thường là Trưởng kho) nhận yêu cầu giấy từ bộ phận và lập PX gồm bộ phận nhận (Kinh doanh, Marketing hoặc QC), SKU, số lượng, **ngày dự kiến xuất** và lý do bắt buộc. Lập PX chưa giảm tồn. PX không tính thuế GTGT.
2. Kế toán hoặc Ban giám đốc duyệt toàn bộ hoặc từ chối. Nếu đã duyệt nhưng chưa xác nhận xuất, Kế toán hoặc Ban giám đốc có thể hủy và phải nhập lý do.
3. Trưởng kho hoặc Ban giám đốc chuẩn bị hàng, chọn đúng các ID trạng thái Đạt chuẩn, xác nhận người nhận bàn giao và bấm "Xác nhận xuất kho". Hệ thống tự ghi ngày, giờ xác nhận thực tế; nếu thời điểm xác nhận thực tế muộn hơn ngày dự kiến thì bắt buộc nhập lý do. Hệ thống kiểm tra lại từng ID và số lượng khả dụng; không cho xuất ID trạng thái Lỗi (kể cả hàng ở Khu E), Đã xuất hoặc Đã hoàn trả, và không cho xuất một ID hai lần. Nếu không thể giao đủ lượng đã duyệt, người xác nhận không xác nhận lượng khác với lượng được duyệt; cần hủy PX chưa xác nhận (qua Kế toán/Ban giám đốc) hoặc lập PX mới theo số lượng thực tế.
4. Khi xác nhận thành công, các ID được chọn chuyển sang Đã xuất, vị trí hiện tại hiển thị “Ngoài kho” và vị trí kho cuối cùng được giữ trong lịch sử; tồn khả dụng giảm đúng số ID xuất, sổ kho ghi theo ngày xác nhận thực tế của hệ thống và giá trị xuất tính theo giá vốn bình quân (chưa thuế) tại thời điểm xác nhận. PX đã duyệt nhưng chưa xác nhận không giữ tồn. PX đã xác nhận không được hủy/xóa.

### 7.5. Trả hàng nhà cung cấp

1. Người dùng lập PTH gồm nhà cung cấp, một hoặc nhiều PN nguồn/đợt nhận, các PO nguồn tương ứng (tự xác định từ PN), SKU, các ID cụ thể, số lượng, tình trạng hàng, lý do trả và **ngày dự kiến trả**. Một PTH được liên kết với nhiều PN nếu tất cả PN thuộc cùng một nhà cung cấp; không giới hạn phải cùng một PO. Hệ thống kiểm tra theo từng ID/PN nguồn số lượng đã nhận trừ số đã trả và số đang được giữ trong PTH Chờ duyệt/Đã duyệt, không cho trả vượt lượng thực nhận còn được phép trả. ID trạng thái Lỗi tại E01 là đối tượng chính của PTH. Đơn giá tính tiền trả nhà cung cấp lấy từ PN nguồn tương ứng của từng ID; **PTH có tính thuế GTGT 10%** (tổng tiền = thành tiền chưa thuế + thuế). Giá trị ghi giảm trên sổ kho được tính theo giá vốn bình quân gia quyền chưa thuế tại thời điểm trả, không lấy tổng tiền PTH để giảm tồn.
2. Kế toán hoặc Ban giám đốc duyệt toàn bộ hoặc từ chối. Khi đã duyệt nhưng chưa xác nhận bàn giao, Kế toán hoặc Ban giám đốc có thể hủy PTH và phải nhập lý do.
3. Trưởng kho hoặc Ban giám đốc bàn giao đúng các ID đã duyệt cho nhà cung cấp và bấm "Xác nhận trả hàng". Hệ thống chạy lại toàn bộ kiểm tra ID/PN nguồn trước khi xác nhận: ID tồn tại, đúng SKU, đang Lỗi tại E01, có PN nguồn hợp lệ thuộc cùng nhà cung cấp trên PTH, chưa xuất/trả trước đó, chưa nằm trong PTH khác Chờ duyệt/Đã duyệt và không vượt số lượng thực nhận còn được phép trả theo từng PN. Nếu có ID không hợp lệ, từ chối xác nhận toàn bộ PTH và hiển thị từng ID cùng lý do. Nếu xác nhận muộn hơn ngày dự kiến, bắt buộc nhập lý do xác nhận muộn. Hệ thống tự ghi ngày xác nhận thực tế và thời điểm thực tế theo thời gian hệ thống. Khi thành công, các ID chuyển Đã hoàn trả, vị trí hiện tại hiển thị “Ngoài kho” và vị trí kho cuối cùng được giữ trong lịch sử; tồn hàng lỗi giảm tương ứng và ghi sổ kho theo ngày xác nhận thực tế của hệ thống (giá trị chưa thuế). Thanh toán và công nợ với nhà cung cấp thực hiện ngoài hệ thống.

Sau khi PTH đã xác nhận, không hủy hoặc sửa trực tiếp. Hàng lỗi chờ trả được tách riêng về mặt vật lý tại Khu E và không được xuất nội bộ. Không có quy trình hủy/tiêu hủy sản phẩm.

## 8. Báo cáo thống kê

Báo cáo và sổ kho dùng giá trị gốc (chưa thuế GTGT).

- **Báo cáo tồn kho:** số lượng tổng hợp theo SKU, nhóm theo mẫu và có ảnh; tách số lượng khả dụng (Đạt chuẩn) và số lượng Lỗi chờ trả (Khu E); chi tiết từng ID gồm trạng thái, vị trí, PO/PN nguồn. Bộ lọc: Tất cả / Sắp hết (1–5) / Hết hàng (0) / theo mẫu. Mỗi dòng SKU sắp hết/hết hàng hiển thị thêm số lượng đang nằm trong PO chưa hoàn tất và nút **“Tạo PO”** (xem mục 7.1). Kế toán và Ban giám đốc xem thêm giá trị tồn theo giá vốn bình quân.
- **Báo cáo Xuất - Nhập - Tồn:** chọn khoảng ngày từ - đến; hiển thị theo SKU số dư đầu kỳ, tổng nhập, tổng xuất/trả và số dư cuối kỳ, **tách hàng Đạt chuẩn và hàng Lỗi**. Giao dịch nhập/xuất/trả được tính theo ngày xác nhận thực tế do hệ thống tự ghi nhận, không theo ngày dự kiến. Việc đổi trạng thái ID được thể hiện riêng dưới dạng chuyển phân loại Đạt chuẩn/Lỗi, không tính là nhập hoặc xuất và không làm thay đổi tổng tồn.
- **Sổ kho:** lịch sử biến động theo SKU, truy xuống được từng ID, gồm ngày xác nhận thực tế do hệ thống ghi nhận, thời điểm xác nhận thực tế, loại chứng từ/sự kiện, mã chứng từ hoặc ID liên quan, PO/PN nguồn, nhà cung cấp (khi nhập hoặc trả), bộ phận nhận và lý do (khi xuất), tình trạng hàng (Đạt chuẩn/Lỗi), số lượng nhập, số lượng xuất và tồn sau giao dịch. Sự kiện đổi trạng thái ID được ghi riêng để thể hiện việc chuyển phân loại Đạt chuẩn/Lỗi, không ghi tăng/giảm tổng số lượng nhập/xuất.

Trưởng kho chỉ xem số lượng; Kế toán và Ban giám đốc xem cả giá trị. Báo cáo phản ánh các giao dịch đã xác nhận và dữ liệu tồn đầu kỳ.

## 9. Thông báo đẩy

Thông báo hiển thị trên chuông ở góc màn hình. Bấm vào thông báo sẽ mở thẳng màn hình cần thao tác, kèm nút hành động tương ứng.

| Sự kiện | Người nhận | Bấm vào mở |
|---|---|---|
| PO, PN, PX hoặc PTH vừa lập/chờ duyệt | Kế toán, Ban giám đốc (trừ người lập) | Chứng từ, nút Duyệt và Từ chối |
| Chứng từ được duyệt hoặc từ chối | Người lập; Ban giám đốc nếu do Kế toán xử lý | Chi tiết chứng từ và trạng thái mới |
| PN, PX hoặc PTH đã duyệt nhưng chưa xác nhận | Trưởng kho, Ban giám đốc | Chi tiết chứng từ, nút xác nhận nghiệp vụ tương ứng |
| PO chuyển Nhận một phần | Trưởng kho, Ban giám đốc | Chi tiết PO, các đợt nhập đã xác nhận và nút Đóng đơn |
| SKU mới được tạo với tồn bằng 0; nạp tồn đầu kỳ khiến tồn khả dụng ≤ 5; hoặc tồn giảm từ >5 xuống ≤5 (gộp theo mẫu; thông báo chưa đọc của cùng mẫu được cập nhật, không tạo trùng) | Trưởng kho | Báo cáo tồn kho đã lọc theo mẫu; từ đó dùng nút “Tạo PO” ở từng dòng SKU |
| PO Hoàn thành/Đã đóng; PN, PX hoặc PTH đã xác nhận | Ban giám đốc, Kế toán | Chi tiết chứng từ |

Thông báo có trạng thái chưa đọc và đã đọc. Khi một người đã xử lý, thông báo của người cùng quyền chuyển thành "Đã xử lý bởi tên người đó" và mở ở chế độ chỉ xem. Thông báo lưu 90 ngày.

## 10. Cơ sở hạ tầng và thiết bị

**Mô hình triển khai:** ứng dụng web chạy trên Internet, do Sapo vận hành trên nền tảng đám mây theo hình thức thuê bao. Canifa không mua máy chủ và không cài phần mềm; người dùng truy cập bằng trình duyệt với tài khoản riêng. Thông báo đẩy hiển thị trong hệ thống và gửi tới trình duyệt hoặc điện thoại đã đăng nhập.

**Thiết bị doanh nghiệp đã có (giả định):**

| Vị trí | Thiết bị | Số lượng | Người dùng và mục đích |
|---|---|---|---|
| Văn phòng kho, cạnh cổng nhận hàng | Máy tính để bàn Intel Core i5, RAM 8 GB, SSD 256 GB, Windows 11, màn hình 22 inch | 1 | Trưởng kho lập và quản lý chứng từ |
| Văn phòng kho | Máy in laser A4 | 1 | In chứng từ từ trình duyệt |
| Văn phòng kho | Bộ lưu điện 600 VA | 1 | Giữ máy tính hoạt động khi mất điện ngắn |
| Khu nhận hàng và khu xuất hàng | Máy tính bảng 10 inch, Android | 1 | Trưởng kho xác nhận nhập kho, xuất kho và trả hàng tại chỗ |
| Toàn kho, Khu A đến E | Bộ phát Wi-Fi | 3 | Phủ sóng toàn kho |
| Trụ sở, Số 18 Nguyễn Trãi | Laptop văn phòng | 1 | Kế toán |
| Trụ sở, Số 18 Nguyễn Trãi | Laptop văn phòng | 1 | Ban giám đốc |
| Ban giám đốc | Điện thoại thông minh | 1 | Nhận thông báo đẩy và duyệt chứng từ |
| Kho và trụ sở | Đường truyền cáp quang 100 Mbps | 2 (mỗi nơi 1) | Kết nối Internet |

**Yêu cầu hạ tầng để triển khai:**
- Trình duyệt Chrome hoặc Edge, bản phát hành trong 2 năm gần nhất; màn hình tối thiểu 1366 × 768 với máy tính và 10 inch với máy tính bảng.
- Băng thông tối thiểu 10 Mbps mỗi điểm làm việc, độ trễ dưới 100 ms; Wi-Fi tại kho phủ đủ Khu A đến E, khu nhận hàng và khu xuất hàng.
- Truy cập qua HTTPS cổng 443; mạng doanh nghiệp cho phép truy cập tên miền của hệ thống; không cần mở cổng từ ngoài vào.
- Mỗi tài khoản gắn một địa chỉ email công ty để đăng nhập và nhận thông báo.

**Vận hành:**
- Sao lưu hằng ngày lúc 22:00, giữ 30 ngày; mất dữ liệu tối đa 24 giờ (RPO), khôi phục trong 4 giờ (RTO).
- Khả dụng tối thiểu 99,5% (24/7); trang tải dưới 3 giây trong điều kiện mạng trên.
- Hai môi trường tách biệt: thử nghiệm (đào tạo và kiểm thử) và chính thức.

**Giới hạn:** khi mất Internet, kho ghi tay vào phiếu giấy và nhập bù ngay khi có kết nối trở lại; không có chế độ làm việc ngoại tuyến. Không có ứng dụng di động riêng, không lưu mã vạch sản phẩm, không hỗ trợ quét mã vạch và không tích hợp tự động với thiết bị hoặc phần mềm khác.

## 11. Giả định và giới hạn

- **Go-live** dự kiến trong tháng 11. Dữ liệu tồn đầu kỳ là dữ liệu chuẩn, sạch: toàn bộ hàng Đạt chuẩn, không có hàng lỗi hay trường hợp ngoại lệ. Không có mốc chốt số liệu hay giai đoạn chuyển đổi riêng.
- Tệp nạp tồn đầu kỳ là CSV theo template cố định, gồm SKU, số lượng, vị trí (kệ) và **đơn giá vốn tham chiếu chưa thuế trên mỗi đơn vị**; dữ liệu giá phải đầy đủ và không để trống. Có thể có nhiều dòng cho cùng SKU nếu khác kệ; nếu trùng cả SKU và kệ thì báo lỗi để người dùng gộp thành một dòng. Nếu cùng SKU ở nhiều dòng có đơn giá khác nhau, giá vốn bình quân ban đầu của SKU được tính theo tổng giá trị chia tổng số lượng, không làm tròn. Hệ thống kiểm tra và báo lỗi từng dòng. Khi nạp thành công, hệ thống sinh ID riêng cho từng đơn vị và lưu nguồn là "Tồn đầu kỳ go-live", không giả lập PO/PN nhà cung cấp.
- Nạp tồn đầu kỳ là một đợt go-live, có thể gồm nhiều lần nhập để xử lý các dòng CSV chưa thành công. Chỉ được nhập lại dòng bị lỗi/chưa lưu; không nhập lại hoặc ghi đè dòng đã lưu thành công và đã sinh ID. Trước khi lưu thành công, người dùng được chỉnh sửa tệp CSV nguồn và nhập lại dòng chưa thành công. Sau khi dòng đã được lưu, không cho phép chỉnh trực tiếp hoặc nạp đè tồn. Khi hoàn tất đợt go-live, khóa việc nạp tồn đầu kỳ; mọi biến động sau đó phải đi qua PO, PN, PX, PTH hoặc chức năng đổi trạng thái ID hợp lệ. Việc nạp tồn đầu kỳ được ghi nhật ký (người thực hiện, thời điểm, tệp nguồn, kết quả kiểm tra).
- SKU là mã dùng chung cho một loại hàng/biến thể; mỗi đơn vị hàng vật lý có một ID riêng, chỉ được tạo khi xác nhận nhập thành công hoặc nạp tồn đầu kỳ go-live. Mọi giao dịch xuất/trả phải chỉ rõ các ID thực tế để tránh xuất hoặc trả trùng.
- **Giới hạn xử lý sai sót sau xác nhận:** hệ thống không có chức năng sửa, xóa hoặc đảo chứng từ/giao dịch đã xác nhận. Giao dịch gốc luôn được giữ cùng nhật ký. Trường hợp phát hiện ID đang ở kho bị lỗi sau nhập, dùng chức năng đổi trạng thái ID (Đạt chuẩn ↔ Lỗi) theo quy tắc tại mục 5; hàng lỗi có thể trả bằng PTH. Hàng thiếu hoặc giao bù xử lý bằng PO mới + PN mới. Các sai lệch khác (ví dụ nhập nhầm SKU hoặc số lượng đã xác nhận) nằm ngoài khả năng của hệ thống; được ghi nhận bằng biên bản ngoài hệ thống; đây là giới hạn đã biết của hệ thống.
- Hủy chứng từ chỉ do Kế toán hoặc Ban giám đốc thực hiện đối với chứng từ đã duyệt nhưng chưa được xác nhận thực hiện; bắt buộc nhập lý do và lưu nhật ký. Chứng từ đã xác nhận không được chuyển sang Đã hủy. PO Nhận một phần dùng Đóng đơn nếu nhà cung cấp không giao phần còn lại.
- Thanh toán, công nợ và hạch toán kế toán thực hiện ngoài hệ thống. Giá trị trên báo cáo là giá trị tham chiếu theo giá vốn bình quân gia quyền, không thay thế phần mềm kế toán. Giá trị trả nhà cung cấp trên PTH tính theo giá mua gốc chưa thuế từ PN nguồn cộng VAT 10%; giá trị giảm tồn trên sổ kho tính theo giá vốn bình quân gia quyền chưa thuế tại thời điểm trả. ID tồn đầu kỳ không có PN nguồn; nếu cần trả nhà cung cấp, xử lý bằng biên bản ngoài hệ thống, không lập PTH trong hệ thống.

---

## Phụ lục A. Điểm đã xác nhận

| # | Vị trí | Nội dung | Quyết định |
|---|---|---|---|
| 1 | Mục 2 | Nhà cung cấp | Giữ 5 nhà cung cấp NCC001–NCC005 |
| 2 | Mục 4 | Tự duyệt chứng từ do mình lập | Kế toán và Ban giám đốc được duyệt; chỉ ghi nhật ký |
| 3 | Mục 7.3 | PN có bước duyệt không | Giữ duyệt toàn bộ như các chứng từ khác |
| 4 | Mục 11 | Xử lý sai sót số liệu đã xác nhận | Ghi nhận bằng biên bản ngoài hệ thống, là giới hạn đã biết |
| 5 | Mục 4 | Quyền xác nhận thực hiện và Đóng đơn | Chỉ Trưởng kho và Ban giám đốc; Kế toán không thực hiện |
| 6 | Mục 5, 7.3 | Vị trí hàng nhập | Hàng Đạt chuẩn ở khu A–D; hàng Lỗi ở E01; cùng SKU có hai tình trạng thì tách thành hai dòng |
| 7 | Mục 5, 6 | Đổi trạng thái ID | Chỉ đổi Đạt chuẩn ↔ Lỗi khi ID còn trong kho; bắt buộc lý do và ghi nhật ký; tự cập nhật vị trí và tồn khả dụng |
| 8 | Mục 6 | Sửa chứng từ sau duyệt | Không cho sửa sau duyệt; nếu cần đổi trước xác nhận thì hủy chứng từ đã duyệt và tạo chứng từ mới |
| 9 | Mục 6, 7.3 | Một PN chưa xác nhận trên mỗi PO | Mỗi PO chỉ có một PN chưa xác nhận tại một thời điểm |
| 10 | Mục 6 | Ngày xác nhận thực tế | Hệ thống tự ghi ngày/giờ thực tế; không cho chọn ngày khác hoặc ghi lùi; nếu muộn hơn ngày dự kiến thì bắt buộc nhập lý do |
| 11 | Mục 6, 8, 11 | Giá vốn và PTH | Nhập theo giá mua gốc chưa thuế; xuất và giảm tồn khi trả theo giá vốn bình quân; PTH tính tiền trả nhà cung cấp theo giá mua gốc cộng VAT 10% |
| 12 | Mục 11 | Tồn đầu kỳ | Giá vốn tham chiếu bắt buộc đầy đủ; nạp tồn đầu kỳ một lần khi go-live |
| 13 | Mục 5, 7.1 | Ngừng sử dụng SKU | Chỉ chuyển sang Không sử dụng khi tồn kho bằng 0 và không còn chứng từ liên quan đang xử lý |
| 14 | Mục 5, 7.3 | PN bị từ chối | Là trạng thái kết thúc; sai chứng từ thì lập PN mới, hàng chờ ở khu tiếp nhận tạm; hàng không được chấp nhận thì xử lý bằng biên bản ngoài hệ thống |
| 15 | Mục 5, 7.2–7.3 | PN đang xử lý và hủy PO | Chỉ PN Chờ duyệt/Đã duyệt chặn PN mới cùng PO; phải xóa/hủy PN đang xử lý trước khi hủy PO |
| 16 | Mục 7.2 | PO nhiều SKU | Chỉ Hoàn thành khi từng SKU đã nhận đủ; số lượng Đạt chuẩn và Lỗi đều được tính nếu PN đã xác nhận |
| 17 | Mục 5, 7.4–7.5 | Vị trí ID sau khi xuất/trả | Hiển thị Ngoài kho; giữ vị trí kho cuối cùng trong lịch sử |
| 18 | Mục 5, 6, 8 | Đổi trạng thái ID | Không thay đổi tổng số lượng hoặc tổng giá trị tồn; ghi nhận riêng là chuyển phân loại, không phải nhập/xuất |
| 19 | Mục 5 | Đổi Lỗi sang Đạt chuẩn | Phải kiểm tra lại, nhập lý do và chọn kệ A–D; mặc định kệ chính của SKU |
| 20 | Mục 5, 7.5, 11 | PTH với ID tồn đầu kỳ | Không có PN nguồn nên không lập PTH; xử lý bằng biên bản ngoài hệ thống |
| 21 | Mục 7.1, 8, 9 | Cảnh báo tồn thấp | Tính theo từng SKU khi SKU đang sử dụng có tồn khả dụng ≤ 5 (hàng lỗi/Khu E không tính); thông báo đẩy gộp theo mẫu, chỉ gửi Trưởng kho, cập nhật thay vì tạo trùng nếu chưa đọc; bấm thông báo mở Báo cáo tồn kho đã lọc; thời điểm gửi: tạo SKU tồn 0, nạp đầu kỳ dưới ngưỡng hoặc tồn giảm từ >5 xuống ≤5 |
| 22 | Mục 5, 11 | CSV tồn đầu kỳ | Giá vốn tham chiếu là đơn giá chưa thuế/đơn vị; được nhiều dòng SKU nếu khác kệ; dòng trùng SKU+kệ báo lỗi; chỉ nhập lại dòng chưa thành công |
| 23 | Mục 2, 5, 6 | Thuế GTGT | Thuế đầu vào 10% là cố định, không chỉnh trong hệ thống |
| 24 | Mục 9 | Thông báo hủy chứng từ | Bỏ thông báo “chứng từ cần hủy” vì không có chức năng đề nghị hủy; người có quyền chủ động vào chứng từ để hủy theo quy tắc |
| 25 | Mục 6 | Ngày xác nhận thực tế | Tự ghi theo thời gian hệ thống UTC+7; không cho sửa ngày; nếu muộn hơn ngày dự kiến thì bắt buộc nhập lý do |
| 26 | Mục 5, 7.3 | Kệ chính SKU | Người dùng quản lý thủ công; xác nhận PN không tự động cập nhật kệ chính; từng ID lưu kệ thực tế riêng |
| 27 | Mục 6, 7.5 | PTH nhiều PN nguồn | Một PTH được chọn nhiều PN nếu cùng nhà cung cấp; PO nguồn lấy theo PN; kiểm tra số lượng theo từng PN/ID |
| 28 | Mục 6, 7.5 | Kiểm tra ID khi xác nhận PTH | Kiểm tra SKU, trạng thái Lỗi tại E01, PN nguồn hợp lệ/cùng nhà cung cấp, chưa xuất/trả, không nằm trong PTH đang xử lý khác và không vượt lượng còn được trả |
| 29 | Mục 5, 4 | Ảnh sản phẩm | Gắn theo mẫu + màu (size dùng chung), có ảnh đại diện mẫu dự phòng và ảnh mặc định; Trưởng kho và Ban giám đốc tải/đổi/xóa, Kế toán chỉ xem; JPG/PNG/WEBP ≤ 2MB; ghi nhật ký |
| 30 | Mục 7.1, 8 | Tạo PO từ báo cáo tồn | Nút “Tạo PO” ở dòng SKU trong Báo cáo tồn kho; điền sẵn SKU, nhà cung cấp của PN gần nhất, đơn giá gần nhất; số lượng để trống, bắt buộc nhập; không tự tạo PO, không gợi ý số lượng |
| 31 | Mục 5 | Xem danh mục | Hiển thị thông tin danh mục, số liệu tổng hợp và danh sách sản phẩm thuộc danh mục; sửa: Trưởng kho, Ban giám đốc; xóa chỉ khi chưa có SKU; mã đúng 2 chữ cái |
| 32 | Mục 5 | Trạng thái, xóa, sửa danh mục | Hoạt động/Ngưng hoạt động; xóa (mềm) chỉ khi chưa có SKU; ngưng hoạt động chỉ khi mọi SKU đã Không sử dụng, không tự ngừng hàng loạt; mã và đơn vị tính khóa khi đã có SKU; danh mục Ngưng hoạt động không tạo SKU mới |
| 33 | Mục 5 | Sửa SKU | Trưởng kho/BGĐ sửa kệ chính, màu, size kể cả đã có giao dịch; mã SKU giữ nguyên; không trùng (mẫu, màu, size); ghi nhật ký giá trị cũ/mới |
| 34 | Mục 5, 6 | Thay đổi dữ liệu gốc | Có hiệu lực từ thời điểm sửa; chứng từ lưu bản chụp, cập nhật khi sửa ở Chờ duyệt và khóa từ Đã duyệt; sổ kho giữ thông tin lúc giao dịch |
| 35 | Mục 5, 6 | Xóa mềm | Áp dụng cho tất cả thao tác xóa, không có ngoại lệ; chỉ là xóa mềm, bản ghi vẫn còn trong CSDL; giải phóng ID/giữ chỗ; không cấp lại mã; không khôi phục trên giao diện |

Các quy tắc nghiệp vụ đã được chốt theo các quyết định tại Phụ lục A.

## Phụ lục B. Thay đổi so với bản trước

Đợt cập nhật theo prompt bàn giao (giữ từ lần trước):
1. Loại bỏ toàn bộ nội dung kiểm kê.
2. Bỏ "đề nghị đóng đơn"; không có chức năng "Đề nghị hủy".
3. Khu E chỉ chứa hàng lỗi/bị từ chối chờ trả nhà cung cấp; bỏ "chờ quyết định" và trạng thái PN "Từ chối (chờ xử lý)".
4. Chặn nhập vượt số lượng PO còn lại; bỏ nhánh hàng vượt.
5. Nhập khẩu chỉ CSV theo template cố định.
6. Ngưỡng cảnh báo cố định 5; bỏ trường ngưỡng trong SKU.
7. Kệ chính SKU do người dùng quản lý thủ công; xác nhận nhập không tự động thay đổi kệ chính.
8. Bổ sung ngày dự kiến cho PN, PX, PTH.
9. Làm rõ PO/PN nhiều đợt, Hoàn thành, Nhận một phần, Đã đóng, Đã hủy, ví dụ giao bù bằng PO mới.
10. Báo cáo và sổ kho phản ánh cả hàng Đạt chuẩn và Lỗi.

Đợt cập nhật theo các quyết định mới:
11. Bỏ vấn đề "đối soát cuối tháng mất 2 ngày" khỏi hiện trạng và bỏ chỉ tiêu "đối soát 0,5 ngày" (đi kèm vấn đề đã bỏ).
12. Nhà cung cấp còn 5 (NCC001–NCC005).
13. Danh mục: 4 danh mục chỉ là mẫu ban đầu, vẫn thêm được danh mục mới.
14. Go-live: tồn đầu kỳ chuẩn, sạch, toàn Đạt chuẩn; bỏ mốc chốt số liệu 2 ngày, sổ theo dõi chuyển đổi, biên bản chốt và các bước ký xác nhận liên quan.
15. Mọi người dùng (3 vai trò) được lập, sửa, xóa chứng từ khi chưa duyệt; xóa được ghi nhật ký; bỏ quy tắc "Kế toán không lập chứng từ".
16. Ban giám đốc có toàn quyền, gồm xác nhận nhập/xuất/trả và Đóng đơn.
17. Xác nhận nhập/xuất/trả không giới hạn thời gian (24/7); bỏ khung 08:00–20:00, Thứ Hai–Thứ Bảy cho các thao tác này.
18. PN là ghi nhận hàng đã nhận thực tế, xác nhận nhập là bước hoàn tất.
19. Bỏ duyệt từng phần cho mọi chứng từ: chỉ duyệt/từ chối toàn bộ; bỏ chứng từ con hậu tố -01, -02.
20. Ngày xác nhận nhập/xuất/trả được hệ thống tự ghi theo thời gian thực tế UTC+7, không cho chọn hoặc ghi lùi ngày; xác nhận sớm chỉ cảnh báo, xác nhận muộn hơn ngày dự kiến bắt buộc nhập lý do.
21. Thuế GTGT 10%: có ở PO và PTH; không ở PN, PX, sổ kho và báo cáo (dùng giá trị gốc chưa thuế).
22. Bỏ cụm đối soát còn sót (đối chiếu PN với hóa đơn ở 7.3, đối soát công nợ ở 7.5); chuyển Phụ lục A thành danh sách điểm đã xác nhận.
23. Kế toán và Ban giám đốc được tự duyệt chứng từ do mình lập (chỉ ghi nhật ký).
24. Mọi thao tác chạy 24/7, bỏ giờ hoạt động kho 08:00–20:00 và Chủ nhật nghỉ khỏi mục 2 và mục 10; không có mốc thời gian chốt số liệu.
25. Sai sót số liệu đã xác nhận xử lý bằng biên bản ngoài hệ thống (giới hạn đã biết).
26. Sau duyệt không cho sửa; sau xác nhận khóa chứng từ; nếu cần thay đổi trước xác nhận thì hủy chứng từ đã duyệt và tạo mới.
27. Mỗi PO chỉ có một PN chưa xác nhận tại một thời điểm; hàng cùng SKU nhưng khác tình trạng chất lượng tách thành hai dòng và xác định vị trí riêng.
28. Bổ sung đổi trạng thái ID Đạt chuẩn ↔ Lỗi khi ID còn trong kho, có lý do và nhật ký; tự cập nhật vị trí và tồn khả dụng.
29. Ngày xác nhận là ngày thực tế do hệ thống tự ghi, không cho người dùng chọn/sửa ngày; nếu muộn hơn ngày dự kiến thì bắt buộc nhập lý do.
30. Giá vốn đầu kỳ bắt buộc đầy đủ; nạp tồn đầu kỳ một lần khi go-live.
31. PTH tính tiền trả nhà cung cấp theo giá mua gốc từ PN nguồn cộng VAT 10%; sổ kho ghi giảm theo giá vốn bình quân gia quyền chưa thuế.
32. ID được tìm kiếm và chọn nhiều khi lập PX/PTH; giữ nguyên độ chính xác giá trị, không làm tròn.
33. Làm rõ điều kiện chuyển SKU sang Không sử dụng; phải hết tồn và không còn chứng từ liên quan đang xử lý.
34. Làm rõ xử lý PN bị từ chối do sai chứng từ so với hàng không được chấp nhận; PN bị từ chối là trạng thái kết thúc.
35. Làm rõ PO chỉ Hoàn thành khi từng SKU nhận đủ; PN đang xử lý, PN kết thúc và điều kiện hủy PO.
36. Bổ sung vị trí Ngoài kho cho ID Đã xuất/Đã hoàn trả và lưu vị trí kho cuối cùng trong lịch sử.
37. Bổ sung cách đổi Lỗi sang Đạt chuẩn, quy tắc ghi sổ khi đổi trạng thái ID và kiểm tra toàn bộ ID trước xác nhận PX/PTH.
38. Làm rõ giới hạn PTH với ID tồn đầu kỳ không có PN nguồn.
39. Chuẩn hóa cảnh báo tồn thấp cho SKU mới, tồn đầu kỳ và trường hợp vượt ngưỡng rồi giảm lại.
40. Làm rõ giá vốn đơn vị tồn đầu kỳ, dòng trùng SKU/kệ và quy tắc nhập lại các dòng CSV chưa thành công.
41. Chốt thuế GTGT đầu vào 10% là cố định; bỏ thông báo hủy không có sự kiện khởi phát.
42. Chuẩn hóa cách xác định ngày xác nhận muộn theo ngày lịch UTC+7.
43. Không cho chọn hoặc ghi lùi Ngày xác nhận; nhập/xuất/trả luôn ghi nhận ngày và thời điểm thực tế của hệ thống.
44. PTH có thể tham chiếu nhiều PN nguồn nếu các PN cùng nhà cung cấp; xác nhận PTH kiểm tra toàn bộ ID và số lượng còn được phép trả.
45. Kệ chính SKU do người dùng quản lý thủ công, không tự đổi theo PN mới.
46. Cho phép một PTH tham chiếu nhiều PN nguồn khi cùng nhà cung cấp; kiểm tra toàn bộ ID và hạn mức trả theo từng PN trước xác nhận.
47. Bỏ quyền chọn/sửa Ngày xác nhận; hệ thống ghi ngày và thời điểm thực tế UTC+7, xác nhận sớm cảnh báo, xác nhận muộn bắt buộc lý do.
48. Bổ sung ảnh sản phẩm gắn theo mẫu + màu, có ảnh đại diện mẫu dự phòng; phân quyền tải ảnh cho Trưởng kho và Ban giám đốc.
49. Cảnh báo tồn thấp tính theo từng SKU; thông báo gộp theo mẫu, chỉ gửi Trưởng kho, cập nhật thay vì tạo trùng khi chưa đọc.
50. Mở thông báo chuyển sang Báo cáo tồn kho đã lọc; Báo cáo bổ sung bộ lọc, ảnh, số lượng Lỗi chờ trả, số lượng trong PO chưa hoàn tất và nút “Tạo PO”.
51. “Tạo PO” điền sẵn SKU, nhà cung cấp và đơn giá gần nhất; số lượng để trống, bắt buộc nhập.
52. Màn hình xem danh mục hiển thị thông tin danh mục, số liệu tổng hợp và sản phẩm liên quan.
53. Danh mục có trạng thái Hoạt động/Ngưng hoạt động; quy tắc xóa, ngừng sử dụng, khóa mã và đơn vị tính; Kế toán chỉ xem.
54. Cho sửa kệ chính, màu, size của SKU sau khi đã có giao dịch; mã SKU giữ nguyên làm định danh.
55. Thay đổi dữ liệu gốc có hiệu lực từ thời điểm sửa; chứng từ lưu bản chụp khóa từ Đã duyệt.
56. Xóa mềm áp dụng cho tất cả thao tác xóa trên hệ thống, không có ngoại lệ.
