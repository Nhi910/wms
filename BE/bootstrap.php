<?php
declare(strict_types=1);
function canifa_db(): PDO {
    static $pdo = null;
    date_default_timezone_set('Asia/Ho_Chi_Minh');
    if ($pdo instanceof PDO) return $pdo;
    $cfg = require __DIR__ . '/config/database.php';
    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s', $cfg['host'], $cfg['port'], $cfg['database'], $cfg['charset']);
    $pdo = new PDO($dsn, $cfg['username'], $cfg['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES=>false]);
    $pdo->exec("SET time_zone = '+07:00'");
    canifa_migrate($pdo);
    seed_canifa($pdo);
    ensure_admin_state($pdo);
    normalize_legacy_products($pdo);
    ensure_demo_credentials($pdo);
    canifa_sync_snapshot($pdo);
    return $pdo;
}
function canifa_session_start(): void { if (session_status() !== PHP_SESSION_ACTIVE) { session_name('CANIFA_WMS_SESSID'); session_start(); } }
function canifa_user(): ?array { canifa_session_start();if(!isset($_SESSION['canifa_user']['id']))return null;try{$q=canifa_db()->prepare("SELECT id,employee_code,full_name,email,phone,role,status FROM Users WHERE id=? LIMIT 1");$q->execute([$_SESSION['canifa_user']['id']]);$u=$q->fetch();if(!$u||$u['status']!=='active'){unset($_SESSION['canifa_user']);return null;}$_SESSION['canifa_user']=['id'=>$u['id'],'employee_code'=>$u['employee_code'],'code'=>$u['employee_code'],'name'=>$u['full_name'],'email'=>$u['email'],'phone'=>$u['phone'],'role'=>$u['role']];return $_SESSION['canifa_user'];}catch(Throwable $e){return null;} }
function canifa_require_auth(array $roles=[]): array { $u=canifa_user(); if(!$u) canifa_json(['ok'=>false,'error'=>'Bạn cần đăng nhập để thực hiện thao tác.'],401); if($roles && !in_array($u['role']??'', $roles, true)) canifa_json(['ok'=>false,'error'=>'Bạn không có quyền thực hiện thao tác này.'],403); return $u; }
function canifa_json(array $data, int $status=200): never {
    http_response_code($status); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit;
}
function canifa_column_exists(PDO $pdo, string $table, string $column): bool {
    $q=$pdo->prepare('SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?');
    $q->execute([$table,$column]); return (int)$q->fetchColumn()>0;
}
function canifa_migrate(PDO $pdo): void {
    // Keep upgrades non-destructive: add only missing columns and normalize roles.
    try {
        $meta=$pdo->query("SELECT COLUMN_TYPE,COLUMN_DEFAULT FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='Users' AND COLUMN_NAME='role'")->fetch();
        if($meta && str_contains(strtolower((string)$meta['COLUMN_TYPE']),'warehouse_staff')) $pdo->exec("UPDATE Users SET role='warehouse_manager' WHERE role='warehouse_staff'");
        if($meta && (strtolower((string)$meta['COLUMN_TYPE'])!=="enum('warehouse_manager','accountant','director')" || (string)$meta['COLUMN_DEFAULT']!=='warehouse_manager')) $pdo->exec("ALTER TABLE Users MODIFY role ENUM('warehouse_manager','accountant','director') NOT NULL DEFAULT 'warehouse_manager'");
    } catch (Throwable $e) { error_log('[Canifa migration roles] '.$e->getMessage()); }
    $columns = [
      'model_code' => "CHAR(4) NULL",
      'color_code' => "CHAR(2) NULL",
      'size' => "VARCHAR(10) NULL",
      'description' => "TEXT NULL",
      'primary_shelf_id' => "VARCHAR(64) NULL"
    ];
    foreach ($columns as $column=>$definition) {
      if (!canifa_column_exists($pdo,'Products',$column)) $pdo->exec("ALTER TABLE Products ADD COLUMN `$column` $definition");
    }
    $extraColumns = [
      'Stock_Receipt_Details'=>['shelf_id'=>"VARCHAR(64) NULL", 'condition'=>"ENUM('GOOD','DEFECTIVE') NOT NULL DEFAULT 'GOOD'"],
      'Stock_Receipts'=>['confirmed_by'=>"VARCHAR(64) NULL",'approved_by'=>"VARCHAR(64) NULL",'expected_date'=>"DATE NULL",'late_reason'=>"TEXT NULL",'notes'=>"TEXT NULL"],
      'Purchase_Orders'=>['confirmed_by'=>"VARCHAR(64) NULL",'approved_by'=>"VARCHAR(64) NULL"],
      'Internal_Issues'=>['confirmed_by'=>"VARCHAR(64) NULL",'approved_by'=>"VARCHAR(64) NULL",'reason'=>"TEXT NULL",'expected_date'=>"DATE NULL",'late_reason'=>"TEXT NULL",'receiver_name'=>"VARCHAR(160) NULL"],
      'Supplier_Returns'=>['confirmed_by'=>"VARCHAR(64) NULL",'approved_by'=>"VARCHAR(64) NULL",'expected_date'=>"DATE NULL",'late_reason'=>"TEXT NULL"]
    ];
    foreach($extraColumns as $table=>$items) foreach($items as $column=>$definition) if(!canifa_column_exists($pdo,$table,$column)) $pdo->exec("ALTER TABLE `$table` ADD COLUMN `$column` $definition");
    // Four business category codes used to construct SKU; keep unrelated legacy rows for history.
    $q=$pdo->prepare('INSERT IGNORE INTO Categories(id,code,name,type,status) VALUES(?,?,?,?,?)');
    foreach ([['cat-business-ao','AO','Áo'],['cat-business-qu','QU','Quần'],['cat-business-vd','VD','Váy đầm'],['cat-business-pk','PK','Phụ kiện']] as $c) $q->execute([$c[0],$c[1],$c[2],'manual','active']);
    // Fixed shelf references. Existing rows are retained; add any missing code only.
    $sh=$pdo->prepare('INSERT IGNORE INTO Warehouse_Shelves(id,code,zone,shelf_type,status) VALUES(?,?,?,?,?)');
    foreach (['A'=>6,'B'=>5,'C'=>4,'D'=>5,'E'=>1] as $zone=>$qty) for($i=1;$i<=$qty;$i++) { $code=$zone==='E'?'E01':$zone.str_pad((string)$i,2,'0',STR_PAD_LEFT); $sh->execute(['shelf-'.$code,$code,$zone,$zone==='E'?'defective':'storage','active']); }
    $pdo->exec("UPDATE Warehouse_Shelves SET status='inactive' WHERE code NOT IN ('A01','A02','A03','A04','A05','A06','B01','B02','B03','B04','B05','C01','C02','C03','C04','D01','D02','D03','D04','D05','E01') AND status='active'");
    $extras=$pdo->query("SELECT id FROM Suppliers WHERE code NOT IN ('NCC_THANHCONG','NCC_HOATHO','NCC_VGG','NCC_VIETTIEN','NCC_MAY10')")->fetchAll(PDO::FETCH_COLUMN);
    foreach($extras as $sid){$q=$pdo->prepare('SELECT (SELECT COUNT(*) FROM Purchase_Orders WHERE supplier_id=?)+(SELECT COUNT(*) FROM Stock_Receipts WHERE supplier_id=?)+(SELECT COUNT(*) FROM Supplier_Returns WHERE supplier_id=?)');$q->execute([$sid,$sid,$sid]);if((int)$q->fetchColumn()===0){$d=$pdo->prepare('DELETE FROM Suppliers WHERE id=?');$d->execute([$sid]);}else{$d=$pdo->prepare("UPDATE Suppliers SET status='inactive' WHERE id=?");$d->execute([$sid]);}}
    $seedFile=__DIR__.'/database/seed_state.json';if(is_file($seedFile)){$seed=json_decode((string)file_get_contents($seedFile),true);$ins=$pdo->prepare('INSERT IGNORE INTO Suppliers(id,code,name,phone,email,address,tax_code,website,status) VALUES(?,?,?,?,?,?,?,?,?)');foreach(array_slice($seed['suppliers']??[],0,5) as $sup){$ins->execute([$sup['id'],$sup['code'],$sup['name'],$sup['phone']??null,$sup['email']??null,$sup['address']??null,$sup['taxCode']??null,$sup['website']??null,($sup['status']??'active')==='active'?'active':'inactive']);}}
    // Existing sample rows predate SKU rules; keep them untouched but make new records compliant.
    $exists=(int)$pdo->query("SELECT COUNT(*) FROM Users WHERE employee_code='Admin'")->fetchColumn();
    if (!$exists) {
      $hash=password_hash('Admin@123456', PASSWORD_DEFAULT);
      $q=$pdo->prepare("INSERT INTO Users(id,employee_code,full_name,email,phone,role,status,password_hash) VALUES('admin','Admin','Quản trị hệ thống','admin@canifa.local',NULL,'director','active',?)"); $q->execute([$hash]);
    }
    $pdo->exec("CREATE TABLE IF NOT EXISTS Product_Images (
      id VARCHAR(64) PRIMARY KEY,
      model_key VARCHAR(30) NOT NULL,
      color_code VARCHAR(10) NOT NULL DEFAULT '--',
      file_path VARCHAR(255) NOT NULL,
      original_name VARCHAR(255) NULL,
      mime VARCHAR(40) NOT NULL,
      size_bytes INT NOT NULL,
      uploaded_by VARCHAR(64) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME NULL,
      deleted_by VARCHAR(64) NULL,
      KEY idx_model_color (model_key, color_code),
      KEY idx_model_key (model_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}
function ensure_demo_credentials(PDO $pdo): void {
  try {
    $row=$pdo->query('SELECT state_json FROM App_State WHERE id=1')->fetch();if(!$row)return;$state=json_decode((string)$row['state_json'],true);if(!is_array($state)||!empty($state['_canifaDemoAuthInitialized']))return;
    $q=$pdo->prepare("SELECT id FROM Users WHERE employee_code='Admin' LIMIT 1");$q->execute();$adminId=$q->fetchColumn();$adminHash=password_hash('Admin@123456',PASSWORD_DEFAULT);
    if($adminId){$u=$pdo->prepare('UPDATE Users SET password_hash=? WHERE id=?');$u->execute([$adminHash,$adminId]);}
    else{$u=$pdo->prepare("INSERT INTO Users(id,employee_code,full_name,email,role,status,password_hash) VALUES('admin','Admin','Quản trị hệ thống','admin@canifa.local','director','active',?)");$u->execute([$adminHash]);}
    $demoHash=password_hash('123456',PASSWORD_DEFAULT);$q=$pdo->prepare("UPDATE Users SET password_hash=? WHERE employee_code<>'Admin' AND password_hash IS NULL");$q->execute([$demoHash]);
    $state['_canifaDemoAuthInitialized']=true;$u=$pdo->prepare('UPDATE App_State SET state_json=? WHERE id=1');$u->execute([json_encode($state,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]);
  }catch(Throwable $e){error_log('[Canifa demo credentials] '.$e->getMessage());}
}

function canifa_sync_snapshot(PDO $pdo): void {
  try {
    $q=$pdo->query('SELECT state_json FROM App_State WHERE id=1');$row=$q->fetch();if(!$row)return;$state=json_decode((string)$row['state_json'],true);if(!is_array($state))return;
    $products=$pdo->query('SELECT p.*,c.code category_code,c.name category_name,s.code primary_shelf_code,COALESCE(i.available_qty,0) available_qty,COALESCE(i.defective_qty,0) defective_qty FROM Products p LEFT JOIN Categories c ON c.id=p.category_id LEFT JOIN Warehouse_Shelves s ON s.id=p.primary_shelf_id LEFT JOIN Inventory i ON i.product_id=p.id ORDER BY p.sku')->fetchAll();
    $state['products']=array_map(fn($p)=>['id'=>$p['id'],'code'=>$p['sku'],'sku'=>$p['sku'],'name'=>$p['name'],'description'=>$p['description']??'','category'=>$p['category_name']??'','categoryId'=>$p['category_id'],'categoryCode'=>$p['category_code']??'','modelCode'=>$p['model_code'],'colorCode'=>$p['color_code'],'size'=>$p['size'],'variant'=>trim(($p['color_code']??'').' / '.($p['size']??''),' /'),'unit'=>$p['unit'],'stock'=>(int)$p['available_qty'],'physicalStock'=>(int)$p['available_qty']+(int)$p['defective_qty'],'available'=>(int)$p['available_qty'],'quarantineQty'=>(int)$p['defective_qty'],'reservedQty'=>0,'minStock'=>5,'costPrice'=>(float)$p['weighted_avg_cost'],'importPrice'=>(float)$p['weighted_avg_cost'],'location'=>$p['primary_shelf_code']??'—','primary_shelf_code'=>$p['primary_shelf_code']??'—','status'=>$p['status'],'createdDate'=>$p['created_at']],$products);
    $cats=$pdo->query("SELECT id,code,name FROM Categories WHERE status='active' AND code REGEXP '^[A-Z]{2}$' ORDER BY FIELD(code,'AO','QU','VD','PK'),code")->fetchAll();$state['categories']=array_map(fn($c)=>['id'=>$c['id'],'code'=>$c['code'],'name'=>$c['name'],'type'=>'Thủ công','qty'=>0],$cats);
    $state['suppliers']=$pdo->query("SELECT id,code,name,phone,email,address,tax_code,website,status FROM Suppliers WHERE code IN ('NCC_THANHCONG','NCC_HOATHO','NCC_VGG','NCC_VIETTIEN','NCC_MAY10') ORDER BY FIELD(code,'NCC_THANHCONG','NCC_HOATHO','NCC_VGG','NCC_VIETTIEN','NCC_MAY10')")->fetchAll();
    $po=$pdo->query('SELECT po.*,s.name supplier_name,(SELECT COALESCE(SUM(d.quantity*d.unit_price),0) FROM Purchase_Order_Details d WHERE d.po_id=po.id) total_value FROM Purchase_Orders po JOIN Suppliers s ON s.id=po.supplier_id ORDER BY po.created_at DESC')->fetchAll();$state['purchaseOrders']=array_map(fn($x)=>['id'=>$x['id'],'code'=>$x['po_number'],'number'=>$x['po_number'],'supplierId'=>$x['supplier_id'],'supplierName'=>$x['supplier_name'],'supplier'=>['id'=>$x['supplier_id'],'name'=>$x['supplier_name']],'status'=>$x['status'],'createdDate'=>$x['order_date'],'expectedDate'=>$x['expected_date'],'total'=>(float)$x['total_value'],'totalAmount'=>(float)$x['total_value'],'createdBy'=>$x['created_by']],$po);
    $pn=$pdo->query('SELECT r.*,s.name supplier_name,(SELECT COALESCE(SUM(d.quantity*d.unit_price),0) FROM Stock_Receipt_Details d WHERE d.receipt_id=r.id) total_value FROM Stock_Receipts r JOIN Suppliers s ON s.id=r.supplier_id ORDER BY r.created_at DESC')->fetchAll();$state['receiveOrders']=array_map(fn($x)=>['id'=>$x['id'],'code'=>$x['receipt_number'],'number'=>$x['receipt_number'],'poId'=>$x['po_id'],'supplierId'=>$x['supplier_id'],'supplier'=>['id'=>$x['supplier_id'],'name'=>$x['supplier_name']],'supplierName'=>$x['supplier_name'],'status'=>$x['status'],'createdDate'=>$x['created_at'],'confirmedAt'=>$x['confirmed_at'],'totalAmount'=>(float)$x['total_value']],$pn);
    $px=$pdo->query('SELECT i.*,d.name department_name,d.code department_code,(SELECT COALESCE(SUM(l.unit_cost),0) FROM Inventory_Logs l WHERE l.reference_type=\'PX\' AND l.reference_id=i.id) total_value FROM Internal_Issues i LEFT JOIN Departments d ON d.id=i.department_id ORDER BY i.created_at DESC')->fetchAll();$state['internalExports']=array_map(fn($x)=>['id'=>$x['id'],'code'=>$x['issue_number'],'number'=>$x['issue_number'],'departmentId'=>$x['department_id'],'departmentName'=>$x['department_name'],'department'=>['id'=>$x['department_id'],'name'=>$x['department_name'],'code'=>$x['department_code']],'reason'=>$x['reason'],'status'=>$x['status'],'createdDate'=>$x['created_at'],'confirmedAt'=>$x['confirmed_at'],'totalAmount'=>(float)$x['total_value']],$px);
    $pth=$pdo->query('SELECT r.*,s.name supplier_name,(SELECT COALESCE(SUM(d.quantity*d.original_unit_price),0)*1.1 FROM Supplier_Return_Details d WHERE d.return_id=r.id) total_value FROM Supplier_Returns r JOIN Suppliers s ON s.id=r.supplier_id ORDER BY r.created_at DESC')->fetchAll();$state['returnOrders']=array_map(fn($x)=>['id'=>$x['id'],'code'=>$x['return_number'],'number'=>$x['return_number'],'supplierId'=>$x['supplier_id'],'supplier'=>['id'=>$x['supplier_id'],'name'=>$x['supplier_name']],'supplierName'=>$x['supplier_name'],'reason'=>$x['reason'],'status'=>$x['status'],'createdDate'=>$x['created_at'],'confirmedAt'=>$x['confirmed_at'],'totalAmount'=>(float)$x['total_value']],$pth);
    $logs=$pdo->query('SELECT l.*,p.sku,p.name product_name,u.unit_code FROM Inventory_Logs l JOIN Products p ON p.id=l.product_id LEFT JOIN Product_Units u ON u.id=l.unit_id ORDER BY l.created_at DESC LIMIT 1000')->fetchAll();$state['stockLedger']=array_map(fn($x)=>['id'=>$x['id'],'sku'=>$x['sku'],'productName'=>$x['product_name'],'unitId'=>$x['unit_id'],'unitCode'=>$x['unit_code'],'docCode'=>$x['reference_id'],'docType'=>$x['reference_type'],'txCategory'=>str_contains(strtoupper($x['event_type']),'ISSUE')||str_contains(strtoupper($x['event_type']),'RETURN')?'OUT':(str_contains(strtoupper($x['event_type']),'STATUS')?'ADJUST':'IN'),'changeQty'=>(int)$x['quantity_delta'],'unitPrice'=>(float)$x['unit_cost'],'reason'=>$x['reason'],'createdAt'=>$x['created_at']],$logs);
    $audit=$pdo->query('SELECT * FROM Audit_Logs ORDER BY created_at DESC LIMIT 500')->fetchAll();$state['auditLogs']=array_map(fn($l)=>['id'=>$l['id'],'time'=>$l['created_at'],'actor'=>$l['actor_name'].' ('.$l['actor_role'].')','module'=>$l['entity_type']??'Hệ thống','action'=>$l['action'],'target'=>$l['entity_id']??'—','detail'=>$l['reason']??json_encode(json_decode((string)($l['after_json']??'{}'),true),JSON_UNESCAPED_UNICODE)],$audit);
    unset($state['stocktakes'],$state['stockAdjustments']);$state['notifications']=[];$json=json_encode($state,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);if($json!==(string)$row['state_json']){$u=$pdo->prepare('UPDATE App_State SET state_json=? WHERE id=1');$u->execute([$json]);}
  }catch(Throwable $e){error_log('[Canifa snapshot sync] '.$e->getMessage());}
}

function ensure_admin_state(PDO $pdo): void {
    try {
      $row=$pdo->query('SELECT state_json FROM App_State WHERE id=1')->fetch(); if(!$row) return;
      $state=json_decode((string)$row['state_json'],true); if(!is_array($state)) return;
      if(!isset($state['staff'])||!is_array($state['staff'])) $state['staff']=[];
      foreach($state['staff'] as &$u) if(($u['role']??'')==='warehouse_staff') $u['role']='warehouse_manager'; unset($u);
      $found=false; foreach($state['staff'] as $u) if(($u['id']??'')==='admin') {$found=true;break;}
      if(!$found) $state['staff'][]=['id'=>'admin','code'=>'Admin','name'=>'Quản trị hệ thống','email'=>'admin@canifa.local','phone'=>'','role'=>'director','status'=>'Đang làm việc','avatar'=>'AD'];
      $state['suppliers']=array_slice($state['suppliers']??[],0,5);
      unset($state['stocktakes'],$state['stockAdjustments']);
      $state['auditLogs']=array_values(array_filter($state['auditLogs']??[],fn($l)=>!str_contains(strtolower((string)($l['module']??'').' '.(string)($l['action']??'').' '.(string)($l['detail']??'')),'kiểm kê')));
      $state['notifications']=[];
      $newJson=json_encode($state,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);if($newJson!==(string)$row['state_json']){$q=$pdo->prepare('UPDATE App_State SET state_json=? WHERE id=1');$q->execute([$newJson]);}
    } catch(Throwable $e) { error_log('[Canifa state migration] '.$e->getMessage()); }
}

function normalize_legacy_products(PDO $pdo): void {
    // One-time migration for the bundled demo data only. Never rewrite SKUs once any stock/document history exists.
    try {
      $hasHistory=(int)$pdo->query('SELECT (SELECT COUNT(*) FROM Product_Units)+(SELECT COUNT(*) FROM Purchase_Order_Details)+(SELECT COUNT(*) FROM Stock_Receipt_Details)+(SELECT COUNT(*) FROM Internal_Issue_Details)+(SELECT COUNT(*) FROM Supplier_Return_Details)')->fetchColumn();
      if($hasHistory>0) return;
      $legacy=(int)$pdo->query('SELECT COUNT(*) FROM Products WHERE model_code IS NULL OR color_code IS NULL OR size IS NULL')->fetchColumn();
      if($legacy===0) return;
      $stateRow=$pdo->query('SELECT state_json FROM App_State WHERE id=1')->fetch();if(!$stateRow)return;
      $state=json_decode((string)$stateRow['state_json'],true);if(!is_array($state)||!isset($state['products'])||!is_array($state['products']))return;
      $catRows=$pdo->query("SELECT id,code,name FROM Categories WHERE code IN ('AO','QU','VD','PK')")->fetchAll();$cats=[];foreach($catRows as $c)$cats[$c['code']]=$c;
      $catByCode=['AO'=>$cats['AO']??null,'QU'=>$cats['QU']??null,'VD'=>$cats['VD']??null,'PK'=>$cats['PK']??null];
      $shelfRows=$pdo->query("SELECT id,code FROM Warehouse_Shelves WHERE zone IN ('A','B','C','D') ORDER BY code")->fetchAll();$shelfId=$shelfRows[0]['id']??null;$shelfCode=$shelfRows[0]['code']??'A01';
      $used=[];$skuMap=[];$serial=1;$update=$pdo->prepare('UPDATE Products SET sku=?,model_code=?,color_code=?,size=?,category_id=?,primary_shelf_id=? WHERE id=?');
      foreach($state['products'] as &$p){
        $id=(string)($p['id']??'');if($id==='')continue;$q=$pdo->prepare('SELECT * FROM Products WHERE id=?');$q->execute([$id]);$db=$q->fetch();if(!$db)continue;
        $oldSku=(string)($p['sku']??$db['sku']??'');$code=$oldSku;if($db['model_code']!==null && preg_match('/^[A-Z]{2}-[0-9]{4}-[A-Z]{2}-(S|M|L|XL|XXL|FREE)$/',$code))continue;
        $txt=strtolower((string)($p['name']??'').' '.(string)($p['category']??'').' '.(string)($p['groupType']??'').' '.(string)($p['productType']??''));
        $prefix=(str_contains($txt,'quần')||str_contains($txt,'quan '))?'QU':((str_contains($txt,'váy')||str_contains($txt,'đầm'))?'VD':((str_contains($txt,'tất')||str_contains($txt,'phụ kiện')||str_contains($txt,'vật tư phụ')||str_contains($txt,'khăn')||str_contains($txt,'mũ'))?'PK':'AO'));
        $variant=strtoupper((string)($p['variant']??''));$size='FREE';foreach(['XXL','XL','S','M','L'] as $sz)if(preg_match('/(^|[^A-Z])'.preg_quote($sz,'/').'([^A-Z]|$)/',$variant)){$size=$sz;break;}
        $color='NA';$colors=['DE'=>['đen','black'],'TR'=>['trắng','white'],'XA'=>['xám','grey','gray'],'DO'=>['đỏ','red'],'VA'=>['vàng','yellow'],'HO'=>['hồng','pink'],'XM'=>['xanh','blue','green'],'NA'=>['nâu','brown']];foreach($colors as $cc=>$words){foreach($words as $w)if(str_contains($txt.' '.strtolower($variant),$w)){$color=$cc;break 2;}}
        $cat=$catByCode[$prefix]??$catByCode['AO'];if(!$cat)continue;
        do{$model=str_pad((string)$serial++,4,'0',STR_PAD_LEFT);$sku=$prefix.'-'.$model.'-'.$color.'-'.$size;}while(isset($used[$sku]));$used[$sku]=true;
        $update->execute([$sku,$model,$color,$size,$cat['id'],$shelfId,$id]);if($oldSku!=='')$skuMap[$oldSku]=$sku;
        $p['sku']=$sku;$p['code']=$sku;$p['category']=$cat['name'];$p['categoryId']=$cat['id'];$p['modelCode']=$model;$p['colorCode']=$color;$p['size']=$size;$p['variant']=$color.' / '.$size;$p['location']=$shelfCode;$p['primary_shelf_code']=$shelfCode;$p['minStock']=5;$p['status']='active';
        foreach(['barcode','sellPrice','retailPrice','hasLot','manageBatch','lotCode','maxStock','brand','tags','seo','shippingWeight'] as $bad)unset($p[$bad]);
        // Build unit-level sample stock so summary counts match physical IDs.
        $good=max(0,(int)($p['available']??$p['stock']??0));$bad=max(0,(int)($p['quarantineQty']??0));
        $q=$pdo->prepare('UPDATE Inventory SET available_qty=?,defective_qty=?,reserved_qty=0 WHERE product_id=?');$q->execute([$good,$bad,$id]);
        $ins=$pdo->prepare('INSERT IGNORE INTO Product_Units(id,product_id,unit_code,status,current_shelf_id,last_shelf_id) VALUES(?,?,?,?,?,?)');
        $log=$pdo->prepare('INSERT INTO Inventory_Logs(id,product_id,unit_id,event_type,quantity_delta,unit_cost,reference_type,reference_id,actor_id) VALUES(?,?,?,?,?,?,?,?,?)');
        for($i=1;$i<=$good;$i++){$uid='OPEN-'.$id.'-G'.str_pad((string)$i,4,'0',STR_PAD_LEFT);$uc=$sku.'-'.str_pad((string)$i,4,'0',STR_PAD_LEFT);$ins->execute([$uid,$id,$uc,'GOOD',$shelfId,$shelfId]);if($ins->rowCount()>0)$log->execute(['IL-'.bin2hex(random_bytes(6)),$id,$uid,'OPENING_STOCK',1,(float)($p['costPrice']??0),'OPENING_STOCK','GO-LIVE','admin']);}
        for($i=1;$i<=$bad;$i++){$uid='OPEN-'.$id.'-D'.str_pad((string)$i,4,'0',STR_PAD_LEFT);$uc=$sku.'-'.str_pad((string)($good+$i),4,'0',STR_PAD_LEFT);$eId=$pdo->query("SELECT id FROM Warehouse_Shelves WHERE code='E01' LIMIT 1")->fetchColumn();$ins->execute([$uid,$id,$uc,'DEFECTIVE',$eId,$eId]);if($ins->rowCount()>0)$log->execute(['IL-'.bin2hex(random_bytes(6)),$id,$uid,'OPENING_DEFECTIVE',1,(float)($p['costPrice']??0),'OPENING_STOCK','GO-LIVE','admin']);}
      }
      unset($p);
      $replaceSku=function(&$value) use (&$replaceSku,$skuMap){if(is_array($value)){foreach($value as &$v)$replaceSku($v);unset($v);}elseif(is_string($value)&&isset($skuMap[$value]))$value=$skuMap[$value];};$replaceSku($state);
      $state['categories']=array_values(array_map(fn($c)=>['id'=>$c['id'],'code'=>$c['code'],'name'=>$c['name'],'type'=>'Thủ công','qty'=>0,'createdDate'=>date('d/m/Y')],array_values($cats)));
      $state['suppliers']=array_slice($state['suppliers']??[],0,5);$state['purchaseOrders']=[];$state['receiveOrders']=[];$state['internalExports']=[];$state['returnOrders']=[];unset($state['stocktakes'],$state['stockAdjustments']);
      $logs=$pdo->query('SELECT l.*,p.sku,p.name product_name,u.unit_code FROM Inventory_Logs l JOIN Products p ON p.id=l.product_id LEFT JOIN Product_Units u ON u.id=l.unit_id ORDER BY l.created_at DESC LIMIT 1000')->fetchAll();$state['stockLedger']=array_map(fn($l)=>['id'=>$l['id'],'sku'=>$l['sku'],'productName'=>$l['product_name'],'unitId'=>$l['unit_id'],'unitCode'=>$l['unit_code'],'docCode'=>$l['reference_id'],'docType'=>$l['reference_type'],'txCategory'=>str_contains(strtoupper($l['event_type']),'ISSUE')||str_contains(strtoupper($l['event_type']),'RETURN')?'OUT':'IN','changeQty'=>(int)$l['quantity_delta'],'unitPrice'=>(float)$l['unit_cost'],'reason'=>$l['reason'],'createdAt'=>$l['created_at']],$logs);$state['auditLogs']=[];$state['notifications']=[];
      $q=$pdo->prepare('UPDATE App_State SET state_json=? WHERE id=1');$q->execute([json_encode($state,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]);
    } catch(Throwable $e) { error_log('[Canifa legacy product migration] '.$e->getMessage()); }
}

function seed_canifa(PDO $pdo): void {
    $n = (int)$pdo->query('SELECT COUNT(*) FROM App_State')->fetchColumn();
    if ($n > 0) return;
    $path = __DIR__ . '/database/seed_state.json';
    if (!is_file($path)) return;
    $state = json_decode((string)file_get_contents($path), true);
    if (!is_array($state)) return;
    $pdo->beginTransaction();
    try {
        $ins = $pdo->prepare('INSERT IGNORE INTO Suppliers(id,code,name,phone,email,address,tax_code,website,status) VALUES(?,?,?,?,?,?,?,?,?)');
        foreach (array_slice($state['suppliers'] ?? [], 0, 5) as $s) $ins->execute([$s['id'],$s['code'],$s['name'],$s['phone']??null,$s['email']??null,$s['address']??null,$s['taxCode']??null,$s['website']??null,($s['status']??'active')==='active'?'active':'inactive']);
        $u=$pdo->prepare('INSERT IGNORE INTO Users(id,employee_code,full_name,email,phone,role,status) VALUES(?,?,?,?,?,?,?)');
        foreach (($state['staff']??[]) as $x) $u->execute([$x['id'],$x['code']??$x['id'],$x['name']??$x['id'],$x['email']??($x['id'].'@demo.canifa.local'),$x['phone']??null,(in_array(($x['role']??''),['warehouse_manager','accountant','director'],true)?$x['role']:'warehouse_manager'),($x['status']??'')==='Đang làm việc'?'active':'inactive']);
        $c=$pdo->prepare('INSERT IGNORE INTO Categories(id,code,name,type,status) VALUES(?,?,?,?,?)');
        foreach (($state['categories']??[]) as $x) $c->execute([$x['id'],$x['code']??$x['id'],$x['name']??$x['id'],($x['type']??'')==='Tự động'?'automatic':'manual','active']);
        $d=$pdo->prepare('INSERT IGNORE INTO Departments(id,code,name,manager_name,status) VALUES(?,?,?,?,?)');
        foreach (($state['internalDepartments']??[]) as $x) $d->execute([$x['id']??$x['code'],$x['code']??$x['id'],$x['name']??$x['code'],$x['manager']??null,'active']);
        $sh=$pdo->prepare('INSERT IGNORE INTO Warehouse_Shelves(id,code,zone,shelf_type,status) VALUES(?,?,?,?,?)');
        foreach (['A'=>6,'B'=>5,'C'=>4,'D'=>5,'E'=>1] as $zone=>$qty) for($i=1;$i<=$qty;$i++){ $code=$zone==='E'?'E01':$zone.str_pad((string)$i,2,'0',STR_PAD_LEFT); $sh->execute(['shelf-'.$code,$code,$zone,$zone==='E'?'defective':'storage','active']); }
        $p=$pdo->prepare('INSERT IGNORE INTO Products(id,sku,name,category_id,unit,status,min_stock,weighted_avg_cost) VALUES(?,?,?,?,?,?,?,?)');
        $categoryMap=[]; foreach(($state['categories']??[]) as $x)$categoryMap[$x['name']]=$x['id'];
        $iv=$pdo->prepare('INSERT IGNORE INTO Inventory(id,product_id,available_qty,defective_qty,reserved_qty) VALUES(?,?,?,?,?)');
        $seen=[]; foreach(($state['products']??[]) as $x){$p->execute([$x['id'],$x['sku']??$x['code']??$x['id'],$x['name']??$x['sku']??'Sản phẩm mẫu',$categoryMap[$x['category']??'']??null,$x['unit']??'cái','active',max(0,(int)($x['minStock']??5)),max(0,(float)($x['costPrice']??0))]); if(isset($seen[$x['id']]))continue; $seen[$x['id']]=true; $iv->execute(['inv-'.$x['id'],$x['id'],max(0,(int)($x['available']??$x['stock']??0)),max(0,(int)($x['quarantineQty']??0)),max(0,(int)($x['reservedQty']??0))]);}
        $st=$pdo->prepare('INSERT INTO App_State(id,state_json) VALUES(1,?)'); $st->execute([json_encode($state,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]);
        $pdo->commit();
    } catch(Throwable $e) { if($pdo->inTransaction())$pdo->rollBack(); throw $e; }
}
