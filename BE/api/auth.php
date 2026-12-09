<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/bootstrap.php';
$pdo=canifa_db(); canifa_session_start();
$method=$_SERVER['REQUEST_METHOD']??'GET';
$body=json_decode((string)file_get_contents('php://input'),true); if(!is_array($body))$body=$_POST;
if($method==='GET') { $u=canifa_user(); canifa_json(['ok'=>true,'user'=>$u]); }
if($method!=='POST') canifa_json(['ok'=>false,'error'=>'Method không được hỗ trợ'],405);
$action=(string)($body['action']??'login');
if($action==='logout'){$_SESSION=[];session_destroy();canifa_json(['ok'=>true]);}
$account=trim((string)($body['account']??''));$password=(string)($body['password']??'');
if($account===''||$password==='')canifa_json(['ok'=>false,'error'=>'Vui lòng nhập tài khoản và mật khẩu.'],422);
$q=$pdo->prepare("SELECT id,employee_code,full_name,email,phone,role,status,password_hash FROM Users WHERE employee_code=? OR LOWER(email)=LOWER(?) OR LOWER(full_name)=LOWER(?) LIMIT 1");$q->execute([$account,$account,$account]);$u=$q->fetch();
if(!$u||$u['status']!=='active'||empty($u['password_hash'])||!password_verify($password,$u['password_hash']))canifa_json(['ok'=>false,'error'=>'Tài khoản hoặc mật khẩu không chính xác.'],401);
session_regenerate_id(true);$_SESSION['canifa_user']=['id'=>$u['id'],'employee_code'=>$u['employee_code'],'name'=>$u['full_name'],'email'=>$u['email'],'role'=>$u['role']];
canifa_json(['ok'=>true,'user'=>$_SESSION['canifa_user']]);
