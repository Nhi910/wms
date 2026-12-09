<?php
declare(strict_types=1);require_once dirname(__DIR__).'/bootstrap.php';try{canifa_require_auth();$rows=canifa_db()->query('SELECT id,code,name,phone,email,address,tax_code,website,status,created_at FROM Suppliers ORDER BY code')->fetchAll();canifa_json(['ok'=>true,'data'=>$rows]);}catch(Throwable $e){canifa_json(['ok'=>false,'error'=>'Không tải được danh sách NCC.'],500);}
