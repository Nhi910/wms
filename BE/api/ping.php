<?php
require_once dirname(__DIR__).'/bootstrap.php';
try { $pdo=canifa_db(); canifa_json(['ok'=>true,'service'=>'Canifa WMS PHP API','database'=>'MySQL/MariaDB','databaseName'=>'canifa_wms','time'=>date(DATE_ATOM)]); }
catch(Throwable $e){canifa_json(['ok'=>false,'error'=>'Kết nối MySQL thất bại','detail'=>$e->getMessage()],500);}
