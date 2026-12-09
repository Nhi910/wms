const fs = require('fs');

let code = fs.readFileSync('FE/shared_store.js', 'utf8');

// 1. Remove warehouse_staff from ROLE_INFO
const oldRoleInfoRegex = /const ROLE_INFO = \{[\s\S]*?warehouse_manager: \{/m;
const newRoleInfo = 'const ROLE_INFO = {\n    warehouse_manager: {';
code = code.replace(oldRoleInfoRegex, newRoleInfo);

// 2. Replace any leftover fallback to warehouse_staff
code = code.replace(/ROLE_INFO\.warehouse_staff/g, 'ROLE_INFO.warehouse_manager');
code = code.replace(/role:\s*'warehouse_staff'/g, "role: 'warehouse_manager'");
code = code.replace(/\(Nhân viên kho\)/g, '(Thủ kho)');
code = code.replace(/Nhân viên kho/g, 'Thủ kho');

// 3. Remove suppliers and warehouse_locations from sidebar
code = code.replace(/<li class="nav-sub-item"><a href="suppliers\.html"[\s\S]*?<\/li>\s*/g, '');
code = code.replace(/<li class="nav-sub-item"><a href="warehouse_locations\.html"[\s\S]*?<\/li>\s*/g, '');
code = code.replace(/Tồn kho &amp; Kiểm kê/g, 'Tra cứu Tồn kho');
code = code.replace(/Tồn kho & Kiểm kê/g, 'Tra cứu Tồn kho');

fs.writeFileSync('FE/shared_store.js', code);
console.log('shared_store.js updated successfully!');
