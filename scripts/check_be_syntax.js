const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function checkPHP(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      checkPHP(fullPath);
    } else if (entry.name.endsWith('.php')) {
      try {
        const out = execSync(`"D:\\Xampp\\php\\php.exe" -l "${fullPath}"`, { encoding: 'utf8' });
        console.log(fullPath.replace(/\\/g, '/') + ': OK');
      } catch (err) {
        console.error(fullPath.replace(/\\/g, '/') + ' ERROR: ' + err.message);
      }
    }
  }
}

checkPHP('BE');
