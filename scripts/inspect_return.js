const fs = require('fs');
const content = fs.readFileSync('FE/return_orders.html', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('Chi nhánh trả') || l.includes('Tag') || l.includes('hoàn tiền') || l.includes('refund') || l.includes('viewReturnDetail') || l.includes('print') || l.includes('tabs-header') || l.includes('filter-bar')) {
    console.log((i+1) + ': ' + l.trim());
  }
});
