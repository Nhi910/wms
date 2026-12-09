-- ============================================================
-- CANIFA WMS - 10 mẫu chứng từ bổ sung, đa dạng trạng thái
-- Dùng sau khi đã chạy schema.sql và khởi tạo dữ liệu mẫu của ứng dụng.
-- Không DROP bảng, không xóa dữ liệu hiện có, không cộng/trừ tồn kho.
-- Có thể chạy lại: ID/số chứng từ dùng tiền tố DEMO10 và INSERT IGNORE.
-- Lưu ý: đây là dữ liệu kiểm thử trạng thái; các phiếu chưa xác nhận
-- không tạo Inventory_Logs, không sinh ID vật lý và không đổi tồn kho.
-- ============================================================
USE canifa_wms;
SET NAMES utf8mb4;

DROP TEMPORARY TABLE IF EXISTS tmp_demo10_products;
CREATE TEMPORARY TABLE tmp_demo10_products (
  seq INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL UNIQUE
) ENGINE=MEMORY;
INSERT INTO tmp_demo10_products(product_id)
SELECT id FROM Products WHERE status='active' ORDER BY sku LIMIT 10;

DROP TEMPORARY TABLE IF EXISTS tmp_demo10_suppliers;
CREATE TEMPORARY TABLE tmp_demo10_suppliers (
  seq INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  supplier_id VARCHAR(64) NOT NULL UNIQUE
) ENGINE=MEMORY;
INSERT INTO tmp_demo10_suppliers(supplier_id)
SELECT id FROM Suppliers WHERE status='active' ORDER BY code LIMIT 5;

DROP TEMPORARY TABLE IF EXISTS tmp_demo10_good_units;
CREATE TEMPORARY TABLE tmp_demo10_good_units (
  seq INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  unit_id VARCHAR(64) NOT NULL UNIQUE,
  product_id VARCHAR(64) NOT NULL
) ENGINE=MEMORY;
INSERT INTO tmp_demo10_good_units(unit_id,product_id)
SELECT u.id,u.product_id FROM Product_Units u
WHERE u.status='GOOD' AND u.current_shelf_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM Internal_Issue_Details d WHERE d.unit_id=u.id)
ORDER BY u.created_at,u.id LIMIT 2;

DROP TEMPORARY TABLE IF EXISTS tmp_demo10_defective_units;
CREATE TEMPORARY TABLE tmp_demo10_defective_units (
  seq INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  unit_id VARCHAR(64) NOT NULL UNIQUE,
  product_id VARCHAR(64) NOT NULL,
  source_receipt_id VARCHAR(64),
  source_price DECIMAL(18,4) NOT NULL
) ENGINE=MEMORY;
INSERT INTO tmp_demo10_defective_units(unit_id,product_id,source_receipt_id,source_price)
SELECT u.id,u.product_id,r.id,COALESCE(d.unit_price,0)
FROM Product_Units u
JOIN Stock_Receipt_Details d ON d.id=u.receipt_detail_id
JOIN Stock_Receipts r ON r.id=d.receipt_id
JOIN Warehouse_Shelves sh ON sh.id=u.current_shelf_id
WHERE u.status='DEFECTIVE' AND sh.code='E01' AND r.status='confirmed'
  AND NOT EXISTS (SELECT 1 FROM Supplier_Return_Details rd WHERE rd.unit_id=u.id)
ORDER BY u.created_at,u.id LIMIT 2;

SET @d10_manager := (SELECT id FROM Users WHERE role='warehouse_manager' AND status='active' ORDER BY id LIMIT 1);
SET @d10_accountant := (SELECT id FROM Users WHERE role='accountant' AND status='active' ORDER BY id LIMIT 1);
SET @d10_director := (SELECT id FROM Users WHERE role='director' AND status='active' ORDER BY id LIMIT 1);
SET @d10_department := (SELECT id FROM Departments WHERE status='active' ORDER BY code LIMIT 1);

START TRANSACTION;

-- MẪU 1-3: PO ở trạng thái Chờ duyệt và Đã duyệt, làm nguồn cho các PN thử nghiệm.
INSERT IGNORE INTO Purchase_Orders
(id,po_number,supplier_id,created_by,confirmed_by,approved_by,status,order_date,expected_date,notes,created_at)
SELECT CONCAT('DEMO10-PO-',LPAD(n.seq,2,'0')),
       CONCAT('PO-DEMO10-',LPAD(n.seq,3,'0')),
       s.supplier_id,@d10_manager,NULL,
       CASE WHEN n.seq IN (2,3) THEN @d10_accountant ELSE NULL END,
       CASE n.seq WHEN 1 THEN 'pending' ELSE 'approved' END,
       DATE_SUB(CURDATE(),INTERVAL (4-n.seq) DAY),
       DATE_ADD(CURDATE(),INTERVAL (2+n.seq) DAY),
       CASE n.seq WHEN 1 THEN 'DEMO10: PO chờ duyệt'
                  WHEN 2 THEN 'DEMO10: PO đã duyệt, PN đang chờ xử lý'
                  ELSE 'DEMO10: PO đã duyệt, phục vụ kiểm thử PN khác trạng thái' END,
       DATE_SUB(NOW(),INTERVAL (4-n.seq) DAY)
FROM (SELECT 1 seq UNION ALL SELECT 2 UNION ALL SELECT 3) n
JOIN tmp_demo10_suppliers s ON s.seq=MOD(n.seq-1,(SELECT COUNT(*) FROM tmp_demo10_suppliers))+1
WHERE (SELECT COUNT(*) FROM tmp_demo10_products)>=3;

INSERT IGNORE INTO Purchase_Order_Details(id,po_id,product_id,quantity,unit_price)
SELECT CONCAT('DEMO10-POD-',LPAD(n.seq,2,'0')),
       CONCAT('DEMO10-PO-',LPAD(n.seq,2,'0')),
       p.product_id, 3,
       135000+n.seq*2500
FROM (SELECT 1 seq UNION ALL SELECT 2 UNION ALL SELECT 3) n
JOIN tmp_demo10_products p ON p.seq=n.seq
WHERE EXISTS (SELECT 1 FROM Purchase_Orders po WHERE po.id=CONCAT('DEMO10-PO-',LPAD(n.seq,2,'0')));

-- MẪU 4-6: PN chờ duyệt / đã duyệt chờ xác nhận / bị từ chối.
-- Phiếu liên kết PO đã duyệt; không tác động tồn.
INSERT IGNORE INTO Stock_Receipts
(id,receipt_number,po_id,supplier_id,status,created_by,approved_by,confirmed_by,confirmed_at,created_at)
SELECT CONCAT('DEMO10-PN-',LPAD(n.seq,2,'0')),
       CONCAT('PN-DEMO10-',LPAD(n.seq,3,'0')),
       CONCAT('DEMO10-PO-',LPAD(CASE n.seq WHEN 1 THEN 2 WHEN 2 THEN 3 ELSE 2 END,2,'0')),
       po.supplier_id,
       CASE n.seq WHEN 1 THEN 'pending' WHEN 2 THEN 'approved' ELSE 'rejected' END,
       @d10_manager,
       CASE WHEN n.seq IN (2,3) THEN @d10_accountant ELSE NULL END,
       NULL,NULL,DATE_SUB(NOW(),INTERVAL n.seq DAY)
FROM (SELECT 1 seq UNION ALL SELECT 2 UNION ALL SELECT 3) n
JOIN Purchase_Orders po ON po.id=CONCAT('DEMO10-PO-',LPAD(CASE n.seq WHEN 1 THEN 2 WHEN 2 THEN 3 ELSE 2 END,2,'0'))
WHERE (SELECT COUNT(*) FROM tmp_demo10_products)>=3;

INSERT IGNORE INTO Stock_Receipt_Details
(id,receipt_id,product_id,quantity,unit_price,shelf_id,`condition`)
SELECT CONCAT('DEMO10-PND-',LPAD(n.seq,2,'0')),
       CONCAT('DEMO10-PN-',LPAD(n.seq,2,'0')),
       p.product_id,1,137500+n.seq*2500,sh.id,'GOOD'
FROM (SELECT 1 seq UNION ALL SELECT 2 UNION ALL SELECT 3) n
JOIN tmp_demo10_products p ON p.seq=CASE n.seq WHEN 1 THEN 2 WHEN 2 THEN 3 ELSE 2 END
JOIN Warehouse_Shelves sh ON sh.code='A01'
WHERE EXISTS (SELECT 1 FROM Stock_Receipts r WHERE r.id=CONCAT('DEMO10-PN-',LPAD(n.seq,2,'0')));

-- MẪU 8-9: PX chờ duyệt / bị từ chối. Chỉ tạo chi tiết nếu có ID GOOD
-- đang ở kệ và chưa được dùng trong phiếu xuất khác.
INSERT IGNORE INTO Internal_Issues
(id,issue_number,department_id,status,created_by,approved_by,confirmed_by,reason,confirmed_at,created_at)
SELECT CONCAT('DEMO10-PX-',LPAD(n.seq,2,'0')),
       CONCAT('PX-DEMO10-',LPAD(n.seq,3,'0')),
       @d10_department,
       CASE n.seq WHEN 1 THEN 'pending' ELSE 'rejected' END,
       @d10_manager,
       CASE WHEN n.seq=2 THEN @d10_accountant ELSE NULL END,
       NULL,
       CASE n.seq WHEN 1 THEN 'DEMO10: PX chờ duyệt, tồn chưa giảm'
                  ELSE 'DEMO10: PX bị từ chối, ID vẫn ở trong kho' END,
       NULL,DATE_SUB(NOW(),INTERVAL n.seq HOUR)
FROM (SELECT 1 seq UNION ALL SELECT 2) n
WHERE @d10_department IS NOT NULL;

INSERT IGNORE INTO Internal_Issue_Details(id,issue_id,product_id,unit_id,quantity)
SELECT CONCAT('DEMO10-PXD-',LPAD(g.seq,2,'0')),
       CONCAT('DEMO10-PX-',LPAD(g.seq,2,'0')),
       g.product_id,g.unit_id,1
FROM tmp_demo10_good_units g
WHERE EXISTS (SELECT 1 FROM Internal_Issues i WHERE i.id=CONCAT('DEMO10-PX-',LPAD(g.seq,2,'0')));

-- MẪU 10: PTH chờ duyệt. Chỉ gắn chi tiết nếu CSDL có ID hàng lỗi
-- còn ở E01, đã nhập từ PN xác nhận và chưa nằm trong PTH nào.
INSERT IGNORE INTO Supplier_Returns
(id,return_number,supplier_id,status,created_by,approved_by,confirmed_by,confirmed_at,reason,created_at)
SELECT 'DEMO10-PTH-01','PTH-DEMO10-001',s.supplier_id,'pending',@d10_manager,NULL,NULL,NULL,
       'DEMO10: PTH chờ duyệt; chưa trừ tồn hàng lỗi',NOW()
FROM tmp_demo10_suppliers s WHERE s.seq=1;

INSERT IGNORE INTO Supplier_Return_Details
(id,return_id,product_id,unit_id,source_receipt_id,quantity,original_unit_price)
SELECT CONCAT('DEMO10-PTHD-',LPAD(d.seq,2,'0')),'DEMO10-PTH-01',d.product_id,d.unit_id,d.source_receipt_id,1,d.source_price
FROM tmp_demo10_defective_units d
JOIN Stock_Receipts src ON src.id=d.source_receipt_id AND src.supplier_id=(SELECT supplier_id FROM Supplier_Returns WHERE id='DEMO10-PTH-01')
WHERE d.seq=1;

-- MẪU bổ sung PTH bị từ chối, nếu có ID lỗi thứ hai phù hợp cùng NCC.
INSERT IGNORE INTO Supplier_Returns
(id,return_number,supplier_id,status,created_by,approved_by,confirmed_by,confirmed_at,reason,created_at)
SELECT 'DEMO10-PTH-02','PTH-DEMO10-002',s.supplier_id,'rejected',@d10_manager,@d10_accountant,NULL,NULL,
       'DEMO10: PTH bị từ chối; hàng lỗi vẫn nằm tại E01',NOW()
FROM tmp_demo10_suppliers s WHERE s.seq=1;

INSERT IGNORE INTO Supplier_Return_Details
(id,return_id,product_id,unit_id,source_receipt_id,quantity,original_unit_price)
SELECT CONCAT('DEMO10-PTHD-',LPAD(d.seq+10,2,'0')),'DEMO10-PTH-02',d.product_id,d.unit_id,d.source_receipt_id,1,d.source_price
FROM tmp_demo10_defective_units d
JOIN Stock_Receipts src ON src.id=d.source_receipt_id AND src.supplier_id=(SELECT supplier_id FROM Supplier_Returns WHERE id='DEMO10-PTH-02')
WHERE d.seq=2;

COMMIT;

-- Báo cáo các chứng từ mẫu DEMO10 đã có trong CSDL.
SELECT 'PO' AS loai,po_number AS so_chung_tu,status FROM Purchase_Orders WHERE po_number LIKE 'PO-DEMO10-%'
UNION ALL
SELECT 'PN',receipt_number,status FROM Stock_Receipts WHERE receipt_number LIKE 'PN-DEMO10-%'
UNION ALL
SELECT 'PX',issue_number,status FROM Internal_Issues WHERE issue_number LIKE 'PX-DEMO10-%'
UNION ALL
SELECT 'PTH',return_number,status FROM Supplier_Returns WHERE return_number LIKE 'PTH-DEMO10-%'
ORDER BY loai,so_chung_tu;

DROP TEMPORARY TABLE IF EXISTS tmp_demo10_products;
DROP TEMPORARY TABLE IF EXISTS tmp_demo10_suppliers;
DROP TEMPORARY TABLE IF EXISTS tmp_demo10_good_units;
DROP TEMPORARY TABLE IF EXISTS tmp_demo10_defective_units;
