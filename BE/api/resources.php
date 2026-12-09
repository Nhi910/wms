<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/bootstrap.php';
$pdo=canifa_db();
$user=canifa_require_auth();
$resource=strtolower((string)($_GET['resource']??''));
$method=$_SERVER['REQUEST_METHOD']??'GET';
$map=[
 'suppliers'=>['table'=>'Suppliers','fields'=>['code','name','phone','email','address','tax_code','website','status'],'required'=>['code','name']],
 'categories'=>['table'=>'Categories','fields'=>['code','name','type','status'],'required'=>['code','name']],
 'products'=>['table'=>'Products','fields'=>['name','description','category_id','model_code','color_code','size','unit','primary_shelf_id','status'],'required'=>['name','category_id','model_code','color_code','size','primary_shelf_id']],
 'departments'=>['table'=>'Departments','fields'=>['code','name','manager_name','status'],'required'=>['code','name']],
 'shelves'=>['table'=>'Warehouse_Shelves','fields'=>[],'required'=>[]],
 'product_images'=>['table'=>'Product_Images','fields'=>['model_key','color_code'],'required'=>['model_key']]
];
if(!isset($map[$resource]))canifa_json(['ok'=>false,'error'=>'Resource không hợp lệ.'],404);
$cfg=$map[$resource];$table=$cfg['table'];
function res_body():array{$v=json_decode((string)file_get_contents('php://input'),true);return is_array($v)?$v:$_POST;}
function res_audit(PDO $pdo,array $user,string $action,string $table,string $id,?array $before,?array $after,?string $reason=null):void{
 $q=$pdo->prepare('INSERT INTO Audit_Logs(id,actor_id,actor_name,actor_role,action,entity_type,entity_id,before_json,after_json,reason) VALUES(?,?,?,?,?,?,?,?,?,?)');
 $q->execute(['AUD-'.bin2hex(random_bytes(8)),$user['id'],$user['name'],$user['role'],$action,$table,$id,$before?json_encode($before,JSON_UNESCAPED_UNICODE):null,$after?json_encode($after,JSON_UNESCAPED_UNICODE):null,$reason]);
}
function res_sync_catalog_snapshot(PDO $pdo):void{
 $q=$pdo->query('SELECT state_json FROM App_State WHERE id=1');$row=$q->fetch();if(!$row)return;$state=json_decode((string)$row['state_json'],true);if(!is_array($state))return;
 $cats=$pdo->query("SELECT id,code,name,type,status FROM Categories WHERE status='active' AND code REGEXP '^[A-Z]{2}$' ORDER BY FIELD(code,'AO','QU','VD','PK'),code")->fetchAll();
 $state['categories']=array_map(fn($c)=>['id'=>$c['id'],'code'=>$c['code'],'name'=>$c['name'],'type'=>'Thủ công','qty'=>0,'createdDate'=>date('d/m/Y')],$cats);
 $state['suppliers']=$pdo->query("SELECT id,code,name,phone,email,address,tax_code,website,status FROM Suppliers WHERE code IN ('NCC_THANHCONG','NCC_HOATHO','NCC_VGG','NCC_VIETTIEN','NCC_MAY10') ORDER BY FIELD(code,'NCC_THANHCONG','NCC_HOATHO','NCC_VGG','NCC_VIETTIEN','NCC_MAY10')")->fetchAll();
 $rows=$pdo->query('SELECT p.*,c.code AS category_code,c.name AS category_name,s.code AS primary_shelf_code,COALESCE(i.available_qty,0) AS available_qty,COALESCE(i.defective_qty,0) AS defective_qty FROM Products p LEFT JOIN Categories c ON c.id=p.category_id LEFT JOIN Warehouse_Shelves s ON s.id=p.primary_shelf_id LEFT JOIN Inventory i ON i.product_id=p.id ORDER BY p.sku')->fetchAll();
 $state['products']=array_map(fn($p)=>['id'=>$p['id'],'code'=>$p['sku'],'sku'=>$p['sku'],'name'=>$p['name'],'description'=>$p['description']??'','category'=>$p['category_name']??'','categoryId'=>$p['category_id'],'categoryCode'=>$p['category_code']??'','modelCode'=>$p['model_code'],'colorCode'=>$p['color_code'],'size'=>$p['size'],'variant'=>trim(($p['color_code']??'').' / '.($p['size']??''),' /'),'unit'=>$p['unit'],'stock'=>(int)$p['available_qty'],'physicalStock'=>(int)$p['available_qty']+(int)$p['defective_qty'],'available'=>(int)$p['available_qty'],'quarantineQty'=>(int)$p['defective_qty'],'reservedQty'=>0,'minStock'=>5,'costPrice'=>(float)$p['weighted_avg_cost'],'importPrice'=>(float)$p['weighted_avg_cost'],'location'=>$p['primary_shelf_code']??'—','primary_shelf_code'=>$p['primary_shelf_code']??'—','status'=>$p['status'],'createdDate'=>$p['created_at']],$rows);
 unset($state['stocktakes'],$state['stockAdjustments']);$q=$pdo->prepare('UPDATE App_State SET state_json=? WHERE id=1');$q->execute([json_encode($state,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]);
}
try{
 if($method==='GET'){
  if($resource==='suppliers'){$q=$pdo->query("SELECT id,code,name,phone,email,address,tax_code,website,status,created_at FROM Suppliers WHERE code IN ('NCC_THANHCONG','NCC_HOATHO','NCC_VGG','NCC_VIETTIEN','NCC_MAY10') ORDER BY FIELD(code,'NCC_THANHCONG','NCC_HOATHO','NCC_VGG','NCC_VIETTIEN','NCC_MAY10')");canifa_json(['ok'=>true,'data'=>$q->fetchAll()]);}
  if($resource==='shelves'){$zone=strtoupper((string)($_GET['zone']??''));$sql="SELECT id,code,zone,shelf_type,status FROM Warehouse_Shelves WHERE status='active'";if($zone==='ABCD')$sql.=" AND zone IN ('A','B','C','D')";elseif(in_array($zone,['A','B','C','D','E'],true))$sql.=' AND zone='.$pdo->quote($zone);$sql.=' ORDER BY zone,code';canifa_json(['ok'=>true,'data'=>$pdo->query($sql)->fetchAll()]);}
  if($resource==='categories'&&isset($_GET['sku_form'])){$q=$pdo->query("SELECT id,code,name,status FROM Categories WHERE status='active' AND code REGEXP '^[A-Z]{2}$' ORDER BY FIELD(code,'AO','QU','VD','PK'),code");canifa_json(['ok'=>true,'data'=>$q->fetchAll()]);}
  if($resource==='products'){$q=$pdo->query('SELECT p.*,c.code AS category_code,c.name AS category_name,s.code AS primary_shelf_code,COALESCE(i.available_qty,0) AS available_qty,COALESCE(i.defective_qty,0) AS defective_qty FROM Products p LEFT JOIN Categories c ON c.id=p.category_id LEFT JOIN Warehouse_Shelves s ON s.id=p.primary_shelf_id LEFT JOIN Inventory i ON i.product_id=p.id ORDER BY p.created_at DESC');canifa_json(['ok'=>true,'data'=>$q->fetchAll()]);}
  if($resource==='product_images'){
   $mk=strtoupper(trim((string)($_GET['model_key']??'')));
   if($mk!==''){$q=$pdo->prepare('SELECT * FROM Product_Images WHERE deleted_at IS NULL AND model_key=? ORDER BY created_at DESC');$q->execute([$mk]);canifa_json(['ok'=>true,'data'=>$q->fetchAll()]);}
   $q=$pdo->query('SELECT * FROM Product_Images WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 500');canifa_json(['ok'=>true,'data'=>$q->fetchAll()]);
  }
  $limit=max(1,min(500,(int)($_GET['limit']??200)));$q=$pdo->query("SELECT * FROM `$table` ORDER BY id DESC LIMIT $limit");canifa_json(['ok'=>true,'data'=>$q->fetchAll()]);
 }
 if($resource==='shelves')canifa_json(['ok'=>false,'error'=>'Vị trí kho là danh mục cố định, không thể thêm/sửa/xóa.'],405);
 if(!in_array($method,['POST','PUT','PATCH','DELETE'],true))canifa_json(['ok'=>false,'error'=>'Method không hỗ trợ.'],405);
 $allowedRoles=match($resource){'suppliers'=>['accountant','director'],'categories','products','product_images'=>['warehouse_manager','director'],'departments'=>['accountant','director'],default=>[]};
 if(!in_array($user['role'],$allowedRoles,true))canifa_json(['ok'=>false,'error'=>'Vai trò hiện tại không có quyền thao tác phân hệ này.'],403);
 $data=res_body();$id=trim((string)($data['id']??$_GET['id']??''));
 if($resource==='product_images'&&$method==='POST'){
  $mk=strtoupper(trim((string)($_POST['model_key']??$data['model_key']??'')));
  $cc=strtoupper(trim((string)($_POST['color_code']??$data['color_code']??'--')));
  if($mk===''||!preg_match('/^[A-Z0-9_-]{2,30}$/',$mk))canifa_json(['ok'=>false,'error'=>'Mã mẫu ảnh không hợp lệ.'],422);
  if($cc!=='--'&&!in_array($cc,['DE','TR','XA','DO','VA','HO','XM','NA'],true))canifa_json(['ok'=>false,'error'=>'Mã màu ảnh không hợp lệ.'],422);
  if(!isset($_FILES['image'])||($_FILES['image']['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK)canifa_json(['ok'=>false,'error'=>'Thiếu file ảnh tải lên hoặc file lỗi.'],422);
  $file=$_FILES['image'];
  if((int)$file['size']>2*1024*1024)canifa_json(['ok'=>false,'error'=>'Kích thước ảnh tối đa là 2MB.'],422);
  $finfo=finfo_open(FILEINFO_MIME_TYPE);$mime=$finfo?(string)finfo_file($finfo,$file['tmp_name']):'';if($finfo)finfo_close($finfo);
  $extMap=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'];
  if(!isset($extMap[$mime]))canifa_json(['ok'=>false,'error'=>'Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.'],422);
  $dim=@getimagesize($file['tmp_name']);
  if(!$dim||($dim[0]??0)>4000||($dim[1]??0)>4000)canifa_json(['ok'=>false,'error'=>'Kích thước ảnh không hợp lệ hoặc vượt quá 4000x4000px.'],422);
  $dir=dirname(__DIR__).'/uploads/products';
  if(!is_dir($dir))@mkdir($dir,0755,true);
  $safeName=bin2hex(random_bytes(16)).'.'.$extMap[$mime];
  $dest=$dir.'/'.$safeName;
  if(!move_uploaded_file($file['tmp_name'],$dest))canifa_json(['ok'=>false,'error'=>'Không thể lưu file ảnh lên server.'],500);
  $imgId='IMG-'.bin2hex(random_bytes(7));
  $relPath='BE/uploads/products/'.$safeName;
  $pdo->beginTransaction();
  $pdo->prepare('UPDATE Product_Images SET deleted_at=NOW(),deleted_by=? WHERE model_key=? AND color_code=? AND deleted_at IS NULL')->execute([$user['id'],$mk,$cc]);
  $q=$pdo->prepare('INSERT INTO Product_Images(id,model_key,color_code,file_path,original_name,mime,size_bytes,uploaded_by) VALUES(?,?,?,?,?,?,?,?)');
  $q->execute([$imgId,$mk,$cc,$relPath,substr((string)($file['name']??$safeName),0,255),$mime,(int)$file['size'],$user['id']]);
  $q=$pdo->prepare('SELECT * FROM Product_Images WHERE id=?');$q->execute([$imgId]);$after=$q->fetch();
  res_audit($pdo,$user,'CREATE','Product_Images',$imgId,null,$after,'Tải ảnh mẫu '.$mk.' màu '.$cc);
  $pdo->commit();
  canifa_json(['ok'=>true,'data'=>$after],201);
 }
 if($resource==='products'&&$method==='POST'){
  foreach($cfg['required'] as $f)if(!isset($data[$f])||trim((string)$data[$f])==='')canifa_json(['ok'=>false,'error'=>'Thiếu trường bắt buộc: '.$f],422);
  $name=trim((string)$data['name']);$catId=trim((string)$data['category_id']);$model=trim((string)$data['model_code']);$color=strtoupper(trim((string)$data['color_code']));$size=strtoupper(trim((string)$data['size']));$shelfId=trim((string)$data['primary_shelf_id']);$unit=trim((string)($data['unit']??'Cái'));$desc=trim((string)($data['description']??''));
  if(!preg_match('/^\d{4}$/',$model))canifa_json(['ok'=>false,'error'=>'Mã mẫu phải gồm đúng 4 chữ số.'],422);
  if(!in_array($color,['DE','TR','XA','DO','VA','HO','XM','NA'],true))canifa_json(['ok'=>false,'error'=>'Mã màu không hợp lệ.'],422);
  if(!in_array($size,['S','M','L','XL','XXL','FREE'],true))canifa_json(['ok'=>false,'error'=>'Size không hợp lệ.'],422);
  if(!in_array($unit,['Cái','Đôi','Bộ','Cuộn'],true))canifa_json(['ok'=>false,'error'=>'Đơn vị tính không hợp lệ.'],422);
  $q=$pdo->prepare("SELECT id,code,name FROM Categories WHERE id=? AND status='active' AND code REGEXP '^[A-Z]{2}$'");$q->execute([$catId]);$cat=$q->fetch();if(!$cat)canifa_json(['ok'=>false,'error'=>'Danh mục SKU không hợp lệ.'],422);
  $q=$pdo->prepare("SELECT id,code FROM Warehouse_Shelves WHERE id=? AND status='active' AND zone IN ('A','B','C','D')");$q->execute([$shelfId]);$shelf=$q->fetch();if(!$shelf)canifa_json(['ok'=>false,'error'=>'Kệ chính phải thuộc khu A–D.'],422);
  $sku=$cat['code'].'-'.$model.'-'.$color.'-'.$size;$q=$pdo->prepare('SELECT COUNT(*) FROM Products WHERE sku=?');$q->execute([$sku]);if((int)$q->fetchColumn())canifa_json(['ok'=>false,'error'=>'SKU '.$sku.' đã tồn tại.'],409);
  $id='SKU-'.bin2hex(random_bytes(7));try{$pdo->beginTransaction();$q=$pdo->prepare("INSERT INTO Products(id,sku,model_code,color_code,size,name,description,category_id,primary_shelf_id,unit,status,min_stock,weighted_avg_cost) VALUES(?,?,?,?,?,?,?,?,?,?,'active',5,0)");$q->execute([$id,$sku,$model,$color,$size,$name,$desc!==''?$desc:null,$catId,$shelfId,$unit]);$q=$pdo->prepare('INSERT INTO Inventory(id,product_id,available_qty,defective_qty,reserved_qty) VALUES(?,?,0,0,0)');$q->execute(['INV-'.bin2hex(random_bytes(7)),$id]);$q=$pdo->prepare('SELECT * FROM Products WHERE id=?');$q->execute([$id]);$after=$q->fetch();res_audit($pdo,$user,'CREATE','Products',$id,null,$after,'Tạo SKU '.$sku);res_sync_catalog_snapshot($pdo);$pdo->commit();canifa_json(['ok'=>true,'data'=>array_merge($after,['category_code'=>$cat['code'],'category_name'=>$cat['name'],'primary_shelf_code'=>$shelf['code'],'available_qty'=>0,'defective_qty'=>0])],201);}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();$code=(string)$e->getCode()==='23000'?409:500;canifa_json(['ok'=>false,'error'=>$code===409?'SKU trùng hoặc vi phạm ràng buộc dữ liệu.':'Không thể lưu SKU.','detail'=>$e->getMessage()],$code);}
 }
 if($resource==='products'&&in_array($method,['PUT','PATCH'],true)){
  if(!$id)canifa_json(['ok'=>false,'error'=>'Thiếu mã SKU.'],400);$q=$pdo->prepare('SELECT * FROM Products WHERE id=? FOR UPDATE');$q->execute([$id]);$before=$q->fetch();if(!$before)canifa_json(['ok'=>false,'error'=>'Không tìm thấy SKU.'],404);
  $skuKeys=['category_id','model_code','color_code','size'];$skuEdit=false;foreach($skuKeys as $f)if(array_key_exists($f,$data))$skuEdit=true;
  $q=$pdo->prepare('SELECT (SELECT COUNT(*) FROM Product_Units WHERE product_id=?)+(SELECT COUNT(*) FROM Purchase_Order_Details WHERE product_id=?)+(SELECT COUNT(*) FROM Stock_Receipt_Details WHERE product_id=?)+(SELECT COUNT(*) FROM Internal_Issue_Details WHERE product_id=?)+(SELECT COUNT(*) FROM Supplier_Return_Details WHERE product_id=?)+(SELECT COUNT(*) FROM Inventory_Logs WHERE product_id=?)');$q->execute([$id,$id,$id,$id,$id,$id]);$history=(int)$q->fetchColumn()>0;if($history&&$skuEdit)canifa_json(['ok'=>false,'error'=>'Không được đổi cấu thành SKU sau khi đã phát sinh giao dịch hoặc ID.'],409);
  $values=[];foreach(['name','description','primary_shelf_id','status'] as $f)if(array_key_exists($f,$data))$values[$f]=$data[$f];
  if($skuEdit){$catId=(string)($data['category_id']??$before['category_id']);$model=trim((string)($data['model_code']??$before['model_code']));$color=strtoupper(trim((string)($data['color_code']??$before['color_code'])));$size=strtoupper(trim((string)($data['size']??$before['size'])));if(!preg_match('/^\d{4}$/',$model)||!in_array($color,['DE','TR','XA','DO','VA','HO','XM','NA'],true)||!in_array($size,['S','M','L','XL','XXL','FREE'],true))canifa_json(['ok'=>false,'error'=>'Mã mẫu, màu hoặc size không hợp lệ.'],422);$q=$pdo->prepare("SELECT code FROM Categories WHERE id=? AND status='active' AND code REGEXP '^[A-Z]{2}$'");$q->execute([$catId]);$code=$q->fetchColumn();if(!$code)canifa_json(['ok'=>false,'error'=>'Danh mục SKU không hợp lệ.'],422);$sku=$code.'-'.$model.'-'.$color.'-'.$size;$q=$pdo->prepare('SELECT COUNT(*) FROM Products WHERE sku=? AND id<>?');$q->execute([$sku,$id]);if((int)$q->fetchColumn())canifa_json(['ok'=>false,'error'=>'SKU mới đã tồn tại.'],409);$values+=['sku'=>$sku,'category_id'=>$catId,'model_code'=>$model,'color_code'=>$color,'size'=>$size];}
  if(isset($values['status'])&&!in_array($values['status'],['active','inactive'],true))canifa_json(['ok'=>false,'error'=>'Trạng thái SKU không hợp lệ.'],422);
  if(isset($values['primary_shelf_id'])){$q=$pdo->prepare("SELECT COUNT(*) FROM Warehouse_Shelves WHERE id=? AND zone IN ('A','B','C','D') AND status='active'");$q->execute([$values['primary_shelf_id']]);if(!(int)$q->fetchColumn())canifa_json(['ok'=>false,'error'=>'Kệ chính phải thuộc khu A–D.'],422);}
  if(($values['status']??$before['status'])==='inactive'&&$before['status']!=='inactive'){$q=$pdo->prepare('SELECT COALESCE(available_qty,0)+COALESCE(defective_qty,0) FROM Inventory WHERE product_id=?');$q->execute([$id]);if((int)$q->fetchColumn()>0)canifa_json(['ok'=>false,'error'=>'Chỉ được ngừng sử dụng SKU khi tồn khả dụng và hàng lỗi đều bằng 0.'],409);$q=$pdo->prepare("SELECT (SELECT COUNT(*) FROM Purchase_Order_Details d JOIN Purchase_Orders po ON po.id=d.po_id WHERE d.product_id=? AND po.status IN ('pending','approved','partially_received'))+(SELECT COUNT(*) FROM Stock_Receipt_Details d JOIN Stock_Receipts pn ON pn.id=d.receipt_id WHERE d.product_id=? AND pn.status IN ('pending','approved'))+(SELECT COUNT(*) FROM Internal_Issue_Details d JOIN Internal_Issues px ON px.id=d.issue_id WHERE d.product_id=? AND px.status IN ('pending','approved'))");$q->execute([$id,$id,$id]);if((int)$q->fetchColumn())canifa_json(['ok'=>false,'error'=>'SKU còn chứng từ chờ xử lý; chưa thể ngừng sử dụng.'],409);}
  if(!$values)canifa_json(['ok'=>false,'error'=>'Không có trường hợp hợp lệ để cập nhật.'],422);$sets=[];foreach(array_keys($values) as $f)$sets[]="`$f`=?";$pdo->beginTransaction();$q=$pdo->prepare('UPDATE Products SET '.implode(',',$sets).' WHERE id=?');$q->execute(array_merge(array_values($values),[$id]));$q=$pdo->prepare('SELECT * FROM Products WHERE id=?');$q->execute([$id]);$after=$q->fetch();res_audit($pdo,$user,'UPDATE','Products',$id,$before,$after,$data['reason']??null);res_sync_catalog_snapshot($pdo);$pdo->commit();canifa_json(['ok'=>true,'data'=>$after]);
 }
 if($method==='DELETE'){
  if(!$id)canifa_json(['ok'=>false,'error'=>'Thiếu id.'],400);$q=$pdo->prepare("SELECT * FROM `$table` WHERE id=? FOR UPDATE");$q->execute([$id]);$before=$q->fetch();if(!$before)canifa_json(['ok'=>false,'error'=>'Không tìm thấy bản ghi.'],404);
  if($resource==='product_images'){$pdo->beginTransaction();$pdo->prepare('UPDATE Product_Images SET deleted_at=NOW(),deleted_by=? WHERE id=? AND deleted_at IS NULL')->execute([$user['id'],$id]);res_audit($pdo,$user,'DELETE','Product_Images',$id,$before,null,'Xóa mềm ảnh sản phẩm');$pdo->commit();canifa_json(['ok'=>true]);}
  if($resource==='products'){$q=$pdo->prepare('SELECT (SELECT COUNT(*) FROM Product_Units WHERE product_id=?)+(SELECT COUNT(*) FROM Purchase_Order_Details WHERE product_id=?)+(SELECT COUNT(*) FROM Stock_Receipt_Details WHERE product_id=?)+(SELECT COUNT(*) FROM Internal_Issue_Details WHERE product_id=?)+(SELECT COUNT(*) FROM Supplier_Return_Details WHERE product_id=?)+(SELECT COUNT(*) FROM Inventory_Logs WHERE product_id=?)');$q->execute([$id,$id,$id,$id,$id,$id]);if((int)$q->fetchColumn())canifa_json(['ok'=>false,'error'=>'SKU đã phát sinh giao dịch hoặc ID; không được xóa vật lý.'],409);$pdo->beginTransaction();$pdo->prepare('DELETE FROM Inventory WHERE product_id=?')->execute([$id]);$pdo->prepare('DELETE FROM Products WHERE id=?')->execute([$id]);res_audit($pdo,$user,'DELETE',$table,$id,$before,null);res_sync_catalog_snapshot($pdo);$pdo->commit();canifa_json(['ok'=>true]);}
  if($resource==='suppliers'){$q=$pdo->prepare('SELECT (SELECT COUNT(*) FROM Purchase_Orders WHERE supplier_id=?)+(SELECT COUNT(*) FROM Stock_Receipts WHERE supplier_id=?)+(SELECT COUNT(*) FROM Supplier_Returns WHERE supplier_id=?)');$q->execute([$id,$id,$id]);if((int)$q->fetchColumn())canifa_json(['ok'=>false,'error'=>'NCC có lịch sử chứng từ; hãy ngừng hợp tác thay vì xóa.'],409);}
  if($resource==='categories'){$q=$pdo->prepare('SELECT COUNT(*) FROM Products WHERE category_id=?');$q->execute([$id]);if((int)$q->fetchColumn())canifa_json(['ok'=>false,'error'=>'Danh mục đang được SKU sử dụng; không thể xóa.'],409);}
  $pdo->beginTransaction();$q=$pdo->prepare("DELETE FROM `$table` WHERE id=?");$q->execute([$id]);res_audit($pdo,$user,'DELETE',$table,$id,$before,null);res_sync_catalog_snapshot($pdo);$pdo->commit();canifa_json(['ok'=>true]);
 }
 if($method==='POST')foreach($cfg['required'] as $f)if(!isset($data[$f])||trim((string)$data[$f])==='')canifa_json(['ok'=>false,'error'=>'Thiếu trường bắt buộc: '.$f],422);
 if($resource==='categories'){if(isset($data['code'])){$data['code']=strtoupper(trim((string)$data['code']));if(!preg_match('/^[A-Z]{2}$/',$data['code']))canifa_json(['ok'=>false,'error'=>'Mã danh mục phải gồm đúng 2 chữ cái in hoa.'],422);}}
 if($resource==='suppliers'&&$method==='POST'&&(int)$pdo->query('SELECT COUNT(*) FROM Suppliers')->fetchColumn()>=5)canifa_json(['ok'=>false,'error'=>'Danh mục NCC giới hạn đúng 5 nhà cung cấp theo quy trình.'],409);
 $fields=[];foreach($cfg['fields'] as $f)if(array_key_exists($f,$data))$fields[$f]=$data[$f];
 if($method==='POST'){$newId=$id?:strtoupper(substr($resource,0,3)).'-'.bin2hex(random_bytes(6));$cols=array_merge(['id'],array_keys($fields));$vals=array_merge([$newId],array_values($fields));$pdo->beginTransaction();$q=$pdo->prepare('INSERT INTO `'.$table.'` (`'.implode('`,`',$cols).'`) VALUES ('.implode(',',array_fill(0,count($cols),'?')).')');$q->execute($vals);$q=$pdo->prepare("SELECT * FROM `$table` WHERE id=?");$q->execute([$newId]);$after=$q->fetch();res_audit($pdo,$user,'CREATE',$table,$newId,null,$after);res_sync_catalog_snapshot($pdo);$pdo->commit();canifa_json(['ok'=>true,'data'=>$after],201);}
 if(!$id)canifa_json(['ok'=>false,'error'=>'Thiếu id.'],400);$q=$pdo->prepare("SELECT * FROM `$table` WHERE id=?");$q->execute([$id]);$before=$q->fetch();if(!$before)canifa_json(['ok'=>false,'error'=>'Không tìm thấy bản ghi.'],404);
 if($resource==='categories'&&isset($fields['code'])&&$fields['code']!==$before['code']){$q=$pdo->prepare('SELECT COUNT(*) FROM Products WHERE category_id=?');$q->execute([$id]);if((int)$q->fetchColumn())canifa_json(['ok'=>false,'error'=>'Không thể đổi mã danh mục khi đã có SKU liên kết.'],409);}
 if(!$fields)canifa_json(['ok'=>false,'error'=>'Không có trường cập nhật.'],422);$sets=[];foreach(array_keys($fields) as $f)$sets[]="`$f`=?";$pdo->beginTransaction();$q=$pdo->prepare('UPDATE `'.$table.'` SET '.implode(',',$sets).' WHERE id=?');$q->execute(array_merge(array_values($fields),[$id]));$q=$pdo->prepare("SELECT * FROM `$table` WHERE id=?");$q->execute([$id]);$after=$q->fetch();res_audit($pdo,$user,'UPDATE',$table,$id,$before,$after,$data['reason']??null);res_sync_catalog_snapshot($pdo);$pdo->commit();canifa_json(['ok'=>true,'data'=>$after]);
}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();$code=(string)$e->getCode()==='23000'?409:500;canifa_json(['ok'=>false,'error'=>$code===409?'Dữ liệu trùng hoặc vi phạm ràng buộc CSDL':'Lỗi xử lý dữ liệu','detail'=>$e->getMessage()],$code);}
