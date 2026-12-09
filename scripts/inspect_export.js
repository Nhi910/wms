const fs = require('fs');
const content = fs.readFileSync('FE/internal_export.html', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('Chi nhánh xuất') || l.includes('LSX') || l.includes('BOM') || l.includes('modalSelectBOM') || l.includes('viewExportForm') || l.includes('viewExportDetail') || l.includes('printExport') || l.includes('tabs-header') || l.includes('filter-bar')) {
    console.log((i+1) + ': ' + l.trim());
  }
});
