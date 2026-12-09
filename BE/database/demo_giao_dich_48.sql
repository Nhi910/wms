-- ============================================================
-- CANIFA WMS - 48 chứng từ demo (chạy 1 lần trong phpMyAdmin)
-- 12 PO mua + 12 PN nhập + 12 PX xuất + 12 PTH trả NCC
-- Không DROP bảng, không xóa dữ liệu hiện có.
-- Giả định: đã mở ứng dụng ít nhất một lần để bootstrap dữ liệu mẫu.
-- ============================================================

USE canifa_wms;
SET NAMES utf8mb4;

-- Chặn cộng tồn lặp nếu chạy lại file.
SET @demo_already_seeded := (
  SELECT COUNT(*) FROM Purchase_Orders WHERE po_number = 'PO-DEMO-001'
);

-- Chọn 12 SKU đang hoạt động; dùng bảng tạm để liên kết 48 chứng từ.
DROP TEMPORARY TABLE IF EXISTS tmp_canifa_demo_products;
CREATE TEMPORARY TABLE tmp_canifa_demo_products (
  seq INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL UNIQUE
) ENGINE=MEMORY;

INSERT INTO tmp_canifa_demo_products(product_id)
SELECT id
FROM Products
WHERE status = 'active'
ORDER BY id
LIMIT 12;

-- Lấy 5 NCC mẫu hiện có và 3 bộ phận nhận mẫu.
DROP TEMPORARY TABLE IF EXISTS tmp_canifa_demo_suppliers;
CREATE TEMPORARY TABLE tmp_canifa_demo_suppliers (
  seq INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  supplier_id VARCHAR(64) NOT NULL UNIQUE
) ENGINE=MEMORY;

INSERT INTO tmp_canifa_demo_suppliers(supplier_id)
SELECT id FROM Suppliers WHERE status = 'active' ORDER BY code LIMIT 5;

SET @demo_manager := (SELECT id FROM Users WHERE role='warehouse_manager' AND status='active' ORDER BY id LIMIT 1);
SET @demo_accountant := (SELECT id FROM Users WHERE role='accountant' AND status='active' ORDER BY id LIMIT 1);
SET @demo_director := (SELECT id FROM Users WHERE role='director' AND status='active' ORDER BY id LIMIT 1);
SET @demo_department := (SELECT id FROM Departments WHERE status='active' ORDER BY code LIMIT 1);

START TRANSACTION;

-- 1) 12 ĐƠN MUA (PO): mỗi đơn đặt 3 chiếc của một SKU.
INSERT IGNORE INTO Purchase_Orders
(id, po_number, supplier_id, created_by, confirmed_by, approved_by, status, order_date, expected_date, notes, created_at)
SELECT
  CONCAT('DEMO-PO-', LPAD(p.seq, 2, '0')),
  CONCAT('PO-DEMO-', LPAD(p.seq, 3, '0')),
  s.supplier_id, @demo_manager, @demo_director, @demo_accountant,
  'received',
  DATE_SUB(CURDATE(), INTERVAL (13-p.seq) DAY),
  DATE_SUB(CURDATE(), INTERVAL (10-p.seq) DAY),
  CONCAT('Dữ liệu mẫu mua hàng số ', LPAD(p.seq, 2, '0')),
  DATE_SUB(NOW(), INTERVAL (13-p.seq) DAY)
FROM tmp_canifa_demo_products p
JOIN tmp_canifa_demo_suppliers s ON s.seq = MOD(p.seq-1, 5)+1;

INSERT IGNORE INTO Purchase_Order_Details
(id, po_id, product_id, quantity, unit_price)
SELECT
  CONCAT('DEMO-POD-', LPAD(p.seq, 2, '0')),
  CONCAT('DEMO-PO-', LPAD(p.seq, 2, '0')),
  p.product_id, 3, 120000 + p.seq*1000
FROM tmp_canifa_demo_products p;

-- 2) 12 PHIẾU NHẬP (PN): mỗi PN nhận 2 đạt chuẩn và 1 hàng lỗi.
INSERT IGNORE INTO Stock_Receipts
(id, receipt_number, po_id, supplier_id, status, created_by, confirmed_by, approved_by, confirmed_at, created_at)
SELECT
  CONCAT('DEMO-PN-', LPAD(p.seq, 2, '0')),
  CONCAT('PN-DEMO-', LPAD(p.seq, 3, '0')),
  CONCAT('DEMO-PO-', LPAD(p.seq, 2, '0')),
  s.supplier_id, 'confirmed', @demo_manager, @demo_director, @demo_accountant,
  DATE_SUB(NOW(), INTERVAL (12-p.seq) DAY),
  DATE_SUB(NOW(), INTERVAL (12-p.seq) DAY)
FROM tmp_canifa_demo_products p
JOIN tmp_canifa_demo_suppliers s ON s.seq = MOD(p.seq-1, 5)+1;

INSERT IGNORE INTO Stock_Receipt_Details
(id, receipt_id, product_id, quantity, unit_price, shelf_id, `condition`)
SELECT
  CONCAT('DEMO-PND-G-', LPAD(p.seq, 2, '0')),
  CONCAT('DEMO-PN-', LPAD(p.seq, 2, '0')),
  p.product_id, 2, 120000 + p.seq*1000, sh.id, 'GOOD'
FROM tmp_canifa_demo_products p
JOIN Warehouse_Shelves sh ON sh.code='A01';

INSERT IGNORE INTO Stock_Receipt_Details
(id, receipt_id, product_id, quantity, unit_price, shelf_id, `condition`)
SELECT
  CONCAT('DEMO-PND-D-', LPAD(p.seq, 2, '0')),
  CONCAT('DEMO-PN-', LPAD(p.seq, 2, '0')),
  p.product_id, 1, 120000 + p.seq*1000, sh.id, 'DEFECTIVE'
FROM tmp_canifa_demo_products p
JOIN Warehouse_Shelves sh ON sh.code='E01';

-- 3) Tạo ID vật lý theo PN. Trạng thái cuối phản ánh 1 chiếc đã xuất,
-- 1 chiếc đạt chuẩn còn trong kho, 1 chiếc lỗi đã trả nhà cung cấp.
INSERT IGNORE INTO Product_Units
(id, product_id, unit_code, status, current_shelf_id, last_shelf_id, receipt_detail_id)
SELECT
  CONCAT('DEMO-UNIT-GA-', LPAD(p.seq, 2, '0')),
  p.product_id,
  CONCAT(pr.sku, '-DMO-', LPAD(p.seq, 2, '0'), '-A'),
  'ISSUED', NULL, sh.id, CONCAT('DEMO-PND-G-', LPAD(p.seq, 2, '0'))
FROM tmp_canifa_demo_products p
JOIN Products pr ON pr.id=p.product_id
JOIN Warehouse_Shelves sh ON sh.code='A01';

INSERT IGNORE INTO Product_Units
(id, product_id, unit_code, status, current_shelf_id, last_shelf_id, receipt_detail_id)
SELECT
  CONCAT('DEMO-UNIT-GB-', LPAD(p.seq, 2, '0')),
  p.product_id,
  CONCAT(pr.sku, '-DMO-', LPAD(p.seq, 2, '0'), '-B'),
  'GOOD', sh.id, sh.id, CONCAT('DEMO-PND-G-', LPAD(p.seq, 2, '0'))
FROM tmp_canifa_demo_products p
JOIN Products pr ON pr.id=p.product_id
JOIN Warehouse_Shelves sh ON sh.code='A01';

INSERT IGNORE INTO Product_Units
(id, product_id, unit_code, status, current_shelf_id, last_shelf_id, receipt_detail_id)
SELECT
  CONCAT('DEMO-UNIT-DF-', LPAD(p.seq, 2, '0')),
  p.product_id,
  CONCAT(pr.sku, '-DMO-', LPAD(p.seq, 2, '0'), '-D'),
  'RETURNED', NULL, sh.id, CONCAT('DEMO-PND-D-', LPAD(p.seq, 2, '0'))
FROM tmp_canifa_demo_products p
JOIN Products pr ON pr.id=p.product_id
JOIN Warehouse_Shelves sh ON sh.code='E01';

-- 4) 12 PHIẾU XUẤT (PX): mỗi phiếu xuất 1 ID đạt chuẩn.
INSERT IGNORE INTO Internal_Issues
(id, issue_number, department_id, status, created_by, confirmed_by, approved_by, reason, confirmed_at, created_at)
SELECT
  CONCAT('DEMO-PX-', LPAD(p.seq, 2, '0')),
  CONCAT('PX-DEMO-', LPAD(p.seq, 3, '0')),
  @demo_department, 'confirmed', @demo_manager, @demo_director, @demo_accountant,
  CONCAT('Cấp phát nội bộ phục vụ bộ phận - mẫu ', LPAD(p.seq, 2, '0')),
  DATE_SUB(NOW(), INTERVAL (11-p.seq) DAY),
  DATE_SUB(NOW(), INTERVAL (11-p.seq) DAY)
FROM tmp_canifa_demo_products p;

INSERT IGNORE INTO Internal_Issue_Details
(id, issue_id, product_id, unit_id, quantity)
SELECT
  CONCAT('DEMO-PXD-', LPAD(p.seq, 2, '0')),
  CONCAT('DEMO-PX-', LPAD(p.seq, 2, '0')),
  p.product_id, CONCAT('DEMO-UNIT-GA-', LPAD(p.seq, 2, '0')), 1
FROM tmp_canifa_demo_products p;

-- 5) 12 PHIẾU TRẢ NHÀ CUNG CẤP (PTH): trả ID lỗi về đúng NCC nguồn.
INSERT IGNORE INTO Supplier_Returns
(id, return_number, supplier_id, status, created_by, confirmed_by, approved_by, confirmed_at, reason, created_at)
SELECT
  CONCAT('DEMO-PTH-', LPAD(p.seq, 2, '0')),
  CONCAT('PTH-DEMO-', LPAD(p.seq, 3, '0')),
  s.supplier_id, 'confirmed', @demo_manager, @demo_director, @demo_accountant,
  DATE_SUB(NOW(), INTERVAL (10-p.seq) DAY),
  CONCAT('Trả nhà cung cấp do hàng lỗi - mẫu ', LPAD(p.seq, 2, '0')),
  DATE_SUB(NOW(), INTERVAL (10-p.seq) DAY)
FROM tmp_canifa_demo_products p
JOIN tmp_canifa_demo_suppliers s ON s.seq = MOD(p.seq-1, 5)+1;

INSERT IGNORE INTO Supplier_Return_Details
(id, return_id, product_id, unit_id, source_receipt_id, quantity, original_unit_price)
SELECT
  CONCAT('DEMO-PTHD-', LPAD(p.seq, 2, '0')),
  CONCAT('DEMO-PTH-', LPAD(p.seq, 2, '0')),
  p.product_id,
  CONCAT('DEMO-UNIT-DF-', LPAD(p.seq, 2, '0')),
  CONCAT('DEMO-PN-', LPAD(p.seq, 2, '0')),
  1, 120000 + p.seq*1000
FROM tmp_canifa_demo_products p;

-- Tồn kho tăng ròng +1 đạt chuẩn/SKU; hàng lỗi tăng 1 khi nhập và giảm 1 khi trả.
-- Chỉ cộng một lần để có thể chạy lại file mà không nhân đôi số tồn.
INSERT IGNORE INTO Inventory (id, product_id, available_qty, defective_qty, reserved_qty)
SELECT CONCAT('DEMO-INV-', LPAD(p.seq, 2, '0')), p.product_id, 0, 0, 0
FROM tmp_canifa_demo_products p;

UPDATE Products pr
JOIN tmp_canifa_demo_products p ON p.product_id=pr.id
JOIN Inventory i ON i.product_id=pr.id
SET pr.weighted_avg_cost =
  CASE WHEN (i.available_qty+i.defective_qty+3) > 0
       THEN ((i.available_qty+i.defective_qty)*pr.weighted_avg_cost + 3*(120000+p.seq*1000))
            /(i.available_qty+i.defective_qty+3)
       ELSE 120000+p.seq*1000 END
WHERE @demo_already_seeded = 0;

UPDATE Inventory i
JOIN tmp_canifa_demo_products p ON p.product_id=i.product_id
SET i.available_qty = i.available_qty + 1
WHERE @demo_already_seeded = 0;

-- Sổ kho: 3 đơn vị nhập, 1 đơn vị xuất nội bộ, 1 đơn vị trả NCC cho mỗi SKU.
INSERT IGNORE INTO Inventory_Logs
(id, product_id, unit_id, event_type, quantity_delta, unit_cost, reference_type, reference_id, reason, actor_id)
SELECT CONCAT('DEMO-IL-RGA-', LPAD(p.seq, 2, '0')), p.product_id,
       CONCAT('DEMO-UNIT-GA-', LPAD(p.seq, 2, '0')),
       'RECEIPT_GOOD', 1, 120000+p.seq*1000, 'PN',
       CONCAT('DEMO-PN-', LPAD(p.seq, 2, '0')), 'Nhập hàng đạt chuẩn (demo)', @demo_director
FROM tmp_canifa_demo_products p;

INSERT IGNORE INTO Inventory_Logs
(id, product_id, unit_id, event_type, quantity_delta, unit_cost, reference_type, reference_id, reason, actor_id)
SELECT CONCAT('DEMO-IL-RGB-', LPAD(p.seq, 2, '0')), p.product_id,
       CONCAT('DEMO-UNIT-GB-', LPAD(p.seq, 2, '0')),
       'RECEIPT_GOOD', 1, 120000+p.seq*1000, 'PN',
       CONCAT('DEMO-PN-', LPAD(p.seq, 2, '0')), 'Nhập hàng đạt chuẩn (demo)', @demo_director
FROM tmp_canifa_demo_products p;

INSERT IGNORE INTO Inventory_Logs
(id, product_id, unit_id, event_type, quantity_delta, unit_cost, reference_type, reference_id, reason, actor_id)
SELECT CONCAT('DEMO-IL-RD-', LPAD(p.seq, 2, '0')), p.product_id,
       CONCAT('DEMO-UNIT-DF-', LPAD(p.seq, 2, '0')),
       'RECEIPT_DEFECTIVE', 1, 120000+p.seq*1000, 'PN',
       CONCAT('DEMO-PN-', LPAD(p.seq, 2, '0')), 'Nhập hàng lỗi tại E01 (demo)', @demo_director
FROM tmp_canifa_demo_products p;

INSERT IGNORE INTO Inventory_Logs
(id, product_id, unit_id, event_type, quantity_delta, unit_cost, reference_type, reference_id, reason, actor_id)
SELECT CONCAT('DEMO-IL-PX-', LPAD(p.seq, 2, '0')), p.product_id,
       CONCAT('DEMO-UNIT-GA-', LPAD(p.seq, 2, '0')),
       'INTERNAL_ISSUE', -1, 120000+p.seq*1000, 'PX',
       CONCAT('DEMO-PX-', LPAD(p.seq, 2, '0')), 'Xuất cấp phát nội bộ (demo)', @demo_director
FROM tmp_canifa_demo_products p;

INSERT IGNORE INTO Inventory_Logs
(id, product_id, unit_id, event_type, quantity_delta, unit_cost, reference_type, reference_id, reason, actor_id)
SELECT CONCAT('DEMO-IL-PTH-', LPAD(p.seq, 2, '0')), p.product_id,
       CONCAT('DEMO-UNIT-DF-', LPAD(p.seq, 2, '0')),
       'SUPPLIER_RETURN', -1, 120000+p.seq*1000, 'PTH',
       CONCAT('DEMO-PTH-', LPAD(p.seq, 2, '0')), 'Trả nhà cung cấp do hàng lỗi (demo)', @demo_director
FROM tmp_canifa_demo_products p;

COMMIT;

-- Kiểm tra số lượng chứng từ được tạo.
SELECT 'Đơn mua (PO)' AS loai, COUNT(*) AS so_mau
FROM Purchase_Orders WHERE po_number LIKE 'PO-DEMO-%'
UNION ALL
SELECT 'Phiếu nhập (PN)', COUNT(*)
FROM Stock_Receipts WHERE receipt_number LIKE 'PN-DEMO-%'
UNION ALL
SELECT 'Phiếu xuất (PX)', COUNT(*)
FROM Internal_Issues WHERE issue_number LIKE 'PX-DEMO-%'
UNION ALL
SELECT 'Phiếu trả NCC (PTH)', COUNT(*)
FROM Supplier_Returns WHERE return_number LIKE 'PTH-DEMO-%';

DROP TEMPORARY TABLE IF EXISTS tmp_canifa_demo_products;
DROP TEMPORARY TABLE IF EXISTS tmp_canifa_demo_suppliers;
