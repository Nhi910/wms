<?php
declare(strict_types=1);require_once dirname(__DIR__).'/bootstrap.php';try{$u=canifa_require_auth(['director']);$rows=canifa_db()->query('SELECT * FROM Audit_Logs ORDER BY created_at DESC LIMIT 500')->fetchAll();canifa_json(['ok'=>true,'data'=>$rows]);}catch(Throwable $e){canifa_json(['ok'=>false,'error'=>'Không tải được audit log.'],500);}
