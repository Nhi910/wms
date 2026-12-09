const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'FE', 'shared_store.js');
let code = fs.readFileSync(filePath, 'utf8');

// 1. In CanifaPrint: Compact A4 print styling and downloadPDF
const oldPrintSnippet = `    print(htmlContent) {
      this.injectStyles();
      let box = document.getElementById('canifaPrintContainer');
      if (!box) {
        box = document.createElement('div');
        box.id = 'canifaPrintContainer';
        box.style.display = 'none';
        document.body.appendChild(box);
      }
      box.innerHTML = htmlContent;
      window.print();
    }`;

const newPrintSnippet = `    print(htmlContent) {
      this.injectStyles();
      let box = document.getElementById('canifaPrintContainer');
      if (!box) {
        box = document.createElement('div');
        box.id = 'canifaPrintContainer';
        box.style.display = 'none';
        document.body.appendChild(box);
      }
      box.innerHTML = htmlContent;
      window.print();
    },
    downloadPDF(htmlContent, filename) {
      this.injectStyles();
      let box = document.getElementById('canifaPrintContainer');
      if (!box) {
        box = document.createElement('div');
        box.id = 'canifaPrintContainer';
        box.style.display = 'none';
        document.body.appendChild(box);
      }
      box.innerHTML = htmlContent;
      const fname = filename || 'chung-tu-kho.pdf';
      const runPdf = () => {
        try {
          const opt = {
            margin: [8, 10, 8, 10],
            filename: fname,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
          };
          window.html2pdf().set(opt).from(box).save();
        } catch (e) {
          console.warn('html2pdf error, fallback to print:', e);
          window.print();
        }
      };

      if (typeof window.html2pdf === 'function') {
        runPdf();
      } else {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        s.onload = runPdf;
        s.onerror = () => { window.print(); };
        document.head.appendChild(s);
      }
    }`;

if (code.includes(oldPrintSnippet)) {
  code = code.replace(oldPrintSnippet, newPrintSnippet);
  console.log('Successfully added downloadPDF to CanifaPrint');
} else {
  console.warn('oldPrintSnippet not found in shared_store.js');
}

// 2. Compact A4 print margin in injectStyles:
code = code.replace(
  '@page { size: A4 portrait; margin: 12mm 14mm; }',
  '@page { size: A4 portrait; margin: 8mm 10mm; }'
);
code = code.replace(
  '.print-doc-title { text-align: center; margin: 16px 0 6px; text-transform: uppercase; font-size: 20px; font-weight: 800; letter-spacing: 0.5px; }',
  '.print-doc-title { text-align: center; margin: 8px 0 4px; text-transform: uppercase; font-size: 17px; font-weight: 800; letter-spacing: 0.5px; }'
);
code = code.replace(
  '.print-signatures { display: flex; justify-content: space-between; margin-top: 24px; page-break-inside: avoid; }',
  '.print-signatures { display: flex; justify-content: space-between; margin-top: 14px; page-break-inside: avoid; }'
);
code = code.replace(
  '.print-sig-title { font-weight: bold; font-size: 13px; margin-bottom: 60px; }',
  '.print-sig-title { font-weight: bold; font-size: 12px; margin-bottom: 42px; }'
);

// 3. Inject standard layout CSS & initResizableTable / initSortableTable in CanifaUI
const oldInitLayout = `    initStandardLayout(activeSection, activeSub) {
      if (typeof document === 'undefined') return;
      const sidebar = document.querySelector('aside.sidebar');`;

const newInitLayout = `    initStandardLayout(activeSection, activeSub) {
      if (typeof document === 'undefined') return;
      if (!document.getElementById('canifa-v4-standard-styles')) {
        const st = document.createElement('style');
        st.id = 'canifa-v4-standard-styles';
        st.innerHTML = \`
          .card-table-wrapper {
            display: flex !important;
            flex-direction: column !important;
            height: calc(100vh - 185px) !important;
            overflow: hidden !important;
            background: #fff;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.06);
          }
          .table-responsive-box {
            flex: 1 !important;
            overflow-y: auto !important;
            overflow-x: auto !important;
            min-height: 200px;
          }
          .table-responsive-box thead th,
          .data-table thead th {
            position: sticky !important;
            top: 0 !important;
            background: #f4f6f8 !important;
            z-index: 5 !important;
            box-shadow: 0 1px 0 #d9dde3 !important;
          }
          .filter-bar-nowrap {
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            white-space: nowrap !important;
            padding: 8px 12px !important;
          }
          .filter-bar-nowrap::-webkit-scrollbar {
            height: 4px;
          }
          .filter-bar-nowrap::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 4px;
          }
          .col-resizer {
            position: absolute;
            right: 0;
            top: 0;
            width: 6px;
            height: 100%;
            cursor: col-resize;
            user-select: none;
            z-index: 10;
          }
          .col-resizer:hover {
            background: #0088ff;
          }
          tr.clickable-row {
            cursor: pointer;
            transition: background 0.15s ease;
          }
          tr.clickable-row:hover {
            background-color: #f8fafc !important;
          }
        \`;
        document.head.appendChild(st);
      }
      const sidebar = document.querySelector('aside.sidebar');`;

if (code.includes(oldInitLayout)) {
  code = code.replace(oldInitLayout, newInitLayout);
  console.log('Successfully updated initStandardLayout with standard styles');
} else {
  console.warn('oldInitLayout not found');
}

// 4. Add initResizableTable and initSortableTable to CanifaUI
const oldDownloadCsv = `    downloadCSV(filename, headers, dataRows) {`;
const newTableMethods = `    initResizableTable(tableElement) {
      if (typeof document === 'undefined' || !tableElement) return;
      const table = typeof tableElement === 'string' ? document.querySelector(tableElement) : tableElement;
      if (!table) return;
      const ths = table.querySelectorAll('thead th');
      ths.forEach(th => {
        if (th.querySelector('.col-resizer') || th.classList.contains('no-resize')) return;
        th.style.position = 'relative';
        const resizer = document.createElement('div');
        resizer.className = 'col-resizer';
        resizer.style.cssText = 'position:absolute;top:0;right:0;width:6px;cursor:col-resize;user-select:none;height:100%;z-index:2;';
        th.appendChild(resizer);

        let startX, startWidth;
        resizer.addEventListener('mousedown', (e) => {
          e.stopPropagation();
          startX = e.pageX;
          startWidth = th.offsetWidth;
          document.body.style.cursor = 'col-resize';
          document.body.style.userSelect = 'none';

          const onMouseMove = (moveEvent) => {
            const diff = moveEvent.pageX - startX;
            const newW = Math.max(50, startWidth + diff);
            th.style.width = newW + 'px';
            th.style.minWidth = newW + 'px';
          };
          const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
          };
          document.addEventListener('mousemove', onMouseMove);
          document.addEventListener('mouseup', onMouseUp);
        });
      });
    },

    initSortableTable(tableElement, onSortChange) {
      if (typeof document === 'undefined' || !tableElement) return;
      const table = typeof tableElement === 'string' ? document.querySelector(tableElement) : tableElement;
      if (!table) return;
      const ths = table.querySelectorAll('thead th[data-col]');
      ths.forEach(th => {
        th.style.cursor = 'pointer';
        if (!th.querySelector('.sort-icon')) {
          const icon = document.createElement('i');
          icon.className = 'fa-solid fa-sort sort-icon';
          icon.style.cssText = 'margin-left: 6px; font-size: 11px; opacity: 0.4;';
          th.appendChild(icon);
        }

        th.addEventListener('click', (e) => {
          if (e.target.classList.contains('col-resizer') || e.target.type === 'checkbox') return;
          const colKey = th.getAttribute('data-col');
          const curDir = th.getAttribute('data-dir') || 'none';
          let nextDir = 'asc';
          if (curDir === 'asc') nextDir = 'desc';
          else if (curDir === 'desc') nextDir = 'none';

          ths.forEach(otherTh => {
            otherTh.removeAttribute('data-dir');
            const ic = otherTh.querySelector('.sort-icon');
            if (ic) {
              ic.className = 'fa-solid fa-sort sort-icon';
              ic.style.opacity = '0.4';
            }
          });

          if (nextDir !== 'none') {
            th.setAttribute('data-dir', nextDir);
            const ic = th.querySelector('.sort-icon');
            if (ic) {
              ic.className = nextDir === 'asc' ? 'fa-solid fa-arrow-up-short-wide sort-icon' : 'fa-solid fa-arrow-down-wide-short sort-icon';
              ic.style.opacity = '1';
            }
          }

          if (typeof onSortChange === 'function') {
            onSortChange(colKey, nextDir);
          } else {
            const tbody = table.querySelector('tbody');
            if (!tbody) return;
            const rows = Array.from(tbody.querySelectorAll('tr'));
            if (nextDir === 'none') return;
            const thIndex = Array.from(th.parentNode.children).indexOf(th);
            rows.sort((a, b) => {
              const cellA = (a.children[thIndex]?.innerText || '').trim();
              const cellB = (b.children[thIndex]?.innerText || '').trim();
              const numA = parseFloat(cellA.replace(/[^\\d.-]/g, ''));
              const numB = parseFloat(cellB.replace(/[^\\d.-]/g, ''));
              const isNum = !isNaN(numA) && !isNaN(numB) && cellA.match(/\\d/);
              if (isNum) {
                return nextDir === 'asc' ? numA - numB : numB - numA;
              }
              return nextDir === 'asc' ? cellA.localeCompare(cellB, 'vi') : cellB.localeCompare(cellA, 'vi');
            });
            rows.forEach(r => tbody.appendChild(r));
          }
        });
      });
    },

    downloadCSV(filename, headers, dataRows) {`;

if (code.includes(oldDownloadCsv)) {
  code = code.replace(oldDownloadCsv, newTableMethods);
  console.log('Successfully added initResizableTable & initSortableTable');
} else {
  console.warn('oldDownloadCsv not found');
}

fs.writeFileSync(filePath, code, 'utf8');
console.log('Done enhancing shared_store.js');
