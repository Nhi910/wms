const fs = require('fs');
const content = fs.readFileSync('FE/stock_receiving.html', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('@media print') || l.includes('id="view') || l.includes('function print') || l.includes('printReceipt') || l.includes('tableReceiving') || l.includes('data-table') || l.includes('tabs-header')) {
    console.log((i+1) + ': ' + l.trim());
  }
});
