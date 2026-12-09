<?php
// Cấu hình kết nối MySQL cho XAMPP. Chỉnh nếu MySQL của bạn có mật khẩu.
return [
    'host' => getenv('CANIFA_DB_HOST') ?: '127.0.0.1',
    'port' => getenv('CANIFA_DB_PORT') ?: '3366',
    'database' => getenv('CANIFA_DB_NAME') ?: 'canifa_wms',
    'username' => getenv('CANIFA_DB_USER') ?: 'root',
    'password' => getenv('CANIFA_DB_PASSWORD') !== false ? getenv('CANIFA_DB_PASSWORD') : '',
    'charset' => 'utf8mb4',
];
