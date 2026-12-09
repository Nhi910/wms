const fs = require('fs');
const content = fs.readFileSync('FE/purchase_orders.html', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('id="view') || l.includes('function open') || l.includes('function print') || l.includes('function renderPO') || l.includes('tblPurchaseOrders') || l.includes('data-table')) {
    console.log((i+1) + ': ' + l.trim());
  }
});
