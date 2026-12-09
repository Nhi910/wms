<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/bootstrap.php';
try {
  $pdo=canifa_db();$actor=canifa_require_auth();$method=$_SERVER['REQUEST_METHOD']??'GET';
  if($method==='GET'){$q=$pdo->query('SELECT state_json,updated_at FROM App_State WHERE id=1')->fetch();$state=$q?json_decode($q['state_json'],true):null;if(is_array($state)&&($actor['role']??'')!=='director'){$state['auditLogs']=[];$state['staff']=[['id'=>$actor['id'],'code'=>$actor['employee_code']??$actor['code']??'','name'=>$actor['name'],'email'=>$actor['email']??'','phone'=>$actor['phone']??'','role'=>$actor['role'],'status'=>'Đang làm việc','avatar'=>strtoupper(substr($actor['name'],0,2))]];}canifa_json(['ok'=>true,'state'=>$state,'updatedAt'=>$q['updated_at']??null]);}
  if($method!=='PUT'&&$method!=='POST')canifa_json(['ok'=>false,'error'=>'Method không được hỗ trợ'],405);
  $body=json_decode((string)file_get_contents('php://input'),true);$state=$body['state']??null;
  if(!is_array($state)||!isset($state['products'])||!is_array($state['products']))canifa_json(['ok'=>false,'error'=>'Dữ liệu state không hợp lệ'],400);
  $pdo->beginTransaction();
  try{
    $oldRow=$pdo->query('SELECT state_json FROM App_State WHERE id=1 FOR UPDATE')->fetch();$oldState=$oldRow?json_decode((string)$oldRow['state_json'],true):[];
    // The snapshot is for legacy widgets only. SQL-backed resources/documents always remain authoritative.
    foreach(['products','categories','suppliers','purchaseOrders','receiveOrders','internalExports','returnOrders','stockLedger','auditLogs','_canifaDemoAuthInitialized'] as $key)if(is_array($oldState)&&array_key_exists($key,$oldState))$state[$key]=$oldState[$key];elseif($key==='_canifaDemoAuthInitialized'&&is_array($oldState)&&isset($oldState[$key]))$state[$key]=$oldState[$key];
    unset($state['stocktakes'],$state['stockAdjustments']);$state['suppliers']=array_slice(($state['suppliers']??[]),0,5);$state['notifications']=[];
    if(($actor['role']??'')==='director'){
      foreach(($state['staff']??[]) as $u){if(empty($u['id'])||empty($u['code'])||empty($u['name']))continue;$role=in_array(($u['role']??''),['warehouse_manager','accountant','director'],true)?$u['role']:'warehouse_manager';$status=($u['status']??'')==='Đang làm việc'?'active':'inactive';$q=$pdo->prepare('INSERT INTO Users(id,employee_code,full_name,email,phone,role,status) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),phone=VALUES(phone),role=VALUES(role),status=VALUES(status)');$q->execute([$u['id'],$u['code'],$u['name'],$u['email']??($u['id'].'@demo.canifa.local'),$u['phone']??null,$role,$status]);}
    }else{
      $dbUsers=$pdo->query('SELECT id,employee_code,full_name,email,phone,role,status FROM Users ORDER BY full_name')->fetchAll();$state['staff']=array_map(fn($u)=>['id'=>$u['id'],'code'=>$u['employee_code'],'name'=>$u['full_name'],'email'=>$u['email'],'phone'=>$u['phone'],'role'=>$u['role'],'status'=>$u['status']==='active'?'Đang làm việc':'Ngừng làm việc','avatar'=>strtoupper(substr($u['full_name'],0,2))],$dbUsers);
    }
    $json=json_encode($state,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);$q=$pdo->prepare('INSERT INTO App_State(id,state_json) VALUES(1,?) ON DUPLICATE KEY UPDATE state_json=VALUES(state_json)');$q->execute([$json]);
    $pdo->commit();canifa_json(['ok'=>true,'savedAt'=>date(DATE_ATOM)]);
  }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
}catch(Throwable $e){canifa_json(['ok'=>false,'error'=>'Không thể thao tác CSDL. Kiểm tra database/config và import database/schema.sql.','detail'=>$e->getMessage()],500);}
