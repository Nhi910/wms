const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'FE', 'stock_receiving.html');
let html = fs.readFileSync(filePath, 'utf8');

// 1. Remove old conflicting @media print
const oldPrintCss = `    /* PRINT AREA */
    @media print {
      body * { visibility: hidden !important; }
      #printableOrderArea, #printableOrderArea * { visibility: visible !important; }
      #printableOrderArea { display: block !important; position: fixed; inset: 0; background: #fff; padding: 24px; z-index: 99999; }
    }`;

const newPrintCss = `    /* PRINT AREA - Managed dynamically by CanifaPrint engine */`;

html = html.replace(oldPrintCss, newPrintCss);

// 2. Update filter-bar to filter-bar-nowrap
html = html.replace(
  '<div class="filter-bar">',
  '<div class="filter-bar filter-bar-nowrap">'
);

// 3. Update card-table-wrapper height
html = html.replace(
  '<div class="card-table-wrapper">',
  '<div class="card-table-wrapper" style="height: calc(100vh - 185px); display: flex; flex-direction: column; overflow: hidden;">'
);

// 4. Update tabs to V4 statuses
const oldTabs = `          <div class="tabs-header">
            <div class="tab-item active" id="tabRecAll" onclick="setMainTabFilter('all')">Tất cả đơn nhập</div>
            <div class="tab-item" id="tabRecTrading" onclick="setMainTabFilter('trading')">Đang giao dịch</div>
            <div class="tab-item" id="tabRecDone" onclick="setMainTabFilter('done')">Hoàn thành</div>
          </div>`;

const newTabs = `          <div class="tabs-header">
            <div class="tab-item active" id="tabRecAll" onclick="setMainTabFilter('all')">Tất cả</div>
            <div class="tab-item" id="tabRecPending" onclick="setMainTabFilter('pending')">Chờ duyệt</div>
            <div class="tab-item" id="tabRecApproved" onclick="setMainTabFilter('approved')">Đã duyệt</div>
            <div class="tab-item" id="tabRecDone" onclick="setMainTabFilter('completed')">Đã nhập</div>
          </div>`;

html = html.replace(oldTabs, newTabs);

// 5. Add "Tải PDF" button in viewDetailOrder
const oldPrintBtn = `            <button class="btn-tool-link" onclick="printReceipt()">
              <i class="fa-solid fa-print"></i><span>In phiếu</span>
            </button>`;

const newPrintBtn = `            <button class="btn-tool-link" onclick="printReceipt()">
              <i class="fa-solid fa-print"></i><span>In phiếu nhập (A4)</span>
            </button>
            <button class="btn-tool-link" onclick="downloadReceiptPDF()">
              <i class="fa-solid fa-file-pdf" style="color: #e03131;"></i><span>Tải PDF</span>
            </button>`;

html = html.replace(oldPrintBtn, newPrintBtn);

// 6. Update setMainTabFilter
const oldSetMainTab = `    function setMainTabFilter(tab) {
      currentMainTab = tab;
      ['tabRecAll', 'tabRecTrading', 'tabRecDone'].forEach(t => document.getElementById(t).classList.remove('active'));
      if (tab === 'all') document.getElementById('tabRecAll').classList.add('active');
      if (tab === 'trading') document.getElementById('tabRecTrading').classList.add('active');
      if (tab === 'done') document.getElementById('tabRecDone').classList.add('active');
      currentPage = 1;
      renderReceivesTable();
    }`;

const newSetMainTab = `    function setMainTabFilter(tab) {
      currentMainTab = tab;
      ['tabRecAll', 'tabRecPending', 'tabRecApproved', 'tabRecDone'].forEach(t => {
        const el = document.getElementById(t);
        if (el) el.classList.remove('active');
      });
      if (tab === 'all' && document.getElementById('tabRecAll')) document.getElementById('tabRecAll').classList.add('active');
      if (tab === 'pending' && document.getElementById('tabRecPending')) document.getElementById('tabRecPending').classList.add('active');
      if (tab === 'approved' && document.getElementById('tabRecApproved')) document.getElementById('tabRecApproved').classList.add('active');
      if (tab === 'completed' && document.getElementById('tabRecDone')) document.getElementById('tabRecDone').classList.add('active');
      currentPage = 1;
      renderReceivesTable();
    }`;

html = html.replace(oldSetMainTab, newSetMainTab);

// 7. In getFilteredReceives, handle currentMainTab
const oldFilterTab = `        if (currentMainTab === 'trading' && item.mainStatus !== 'trading') return false;
        if (currentMainTab === 'done' && item.mainStatus !== 'done') return false;`;

const newFilterTab = `        if (currentMainTab === 'pending' && item.status !== 'pending' && item.mainStatus !== 'pending') return false;
        if (currentMainTab === 'approved' && item.status !== 'approved' && item.mainStatus !== 'approved') return false;
        if (currentMainTab === 'completed' && item.status !== 'completed' && item.stockStatus !== 'stocked' && item.mainStatus !== 'done') return false;`;

html = html.replace(oldFilterTab, newFilterTab);

// 8. Make table rows clickable and add resizable/sortable table init
const oldTableBodyMap = `        return \`<tr>\${cells}</tr>\`;
      }).join('');

      checkSelectedRows();`;

const newTableBodyMap = `        return \`<tr class="clickable-row" onclick="openOrderDetail('\${item.code}')" style="cursor:pointer;">\${cells}</tr>\`;
      }).join('');

      checkSelectedRows();
      CanifaUI.initResizableTable('#tableReceives');
      CanifaUI.initSortableTable('#tableReceives');`;

html = html.replace(oldTableBodyMap, newTableBodyMap);

// In cells, make checkbox stopPropagation
html = html.replace(
  '<input type="checkbox" class="row-chk" value="${item.code}" onchange="checkSelectedRows()">',
  '<input type="checkbox" class="row-chk" value="${item.code}" onclick="event.stopPropagation()" onchange="checkSelectedRows()">'
);

// 9. Update printReceipt & add buildReceiptPrintHtml and downloadReceiptPDF
const oldPrintReceiptFn = `    // In phiếu nhập kho chuẩn A4 gửi NCC / Lưu trữ (Quy trình Canifa V4)
    function printReceipt() {
      const st = CanifaStore.getState();
      const order = st.receiveOrders.find(o => o.code === currentDetailOrderCode);
      if (!order) return;`;

const newPrintReceiptFn = `    // Sinh HTML in phiếu nhập kho chuẩn V4
    function buildReceiptPrintHtml(order) {
      const totalQty = order.items.reduce((s, i) => s + Number(i.qty || 0), 0);
      const subTotal = order.items.reduce((s, i) => s + Number(i.amount || (i.qty * i.price) || 0), 0);
      const dateStr = (order.createdDate || '').split(' ')[0] || '14/10/2026';
      const recvDateStr = (order.receivedDate || order.createdDate || '').split(' ')[0] || '14/10/2026';
      const words = CanifaPrint.numberToWords(subTotal);

      return \`
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; line-height: 1.45; font-size: 12.5px;">
          <!-- HEADER -->
          <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 12px;">
            <div>
              <div style="font-size: 18px; font-weight: 800; letter-spacing: 0.5px; color: #000;">CANIFA WMS</div>
              <div style="font-size: 11.5px; color: #475569;">CÔNG TY CỔ PHẦN CANIFA — HỆ THỐNG KHO TỔNG</div>
              <div style="font-size: 11.5px; color: #475569;">Địa chỉ: KCN Phố Nối A, Trưng Trắc, Văn Lâm, Hưng Yên</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 14px; font-weight: 700;">Số PN: <span style="font-family: monospace;">\${order.code}</span></div>
              <div style="font-size: 11.5px; color: #475569;">Ngày lập: \${dateStr}</div>
              <div style="font-size: 11.5px; color: #475569;">Ngày nhập kho: \${recvDateStr}</div>
              \${order.poCode ? \`<div style="font-size: 11.5px; font-weight: 600; color: #0284c7;">Theo PO: \${order.poCode}</div>\` : ''}
            </div>
          </div>

          <!-- TITLE -->
          <div style="text-align: center; margin-bottom: 12px;">
            <h1 style="margin: 0; font-size: 18px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">PHIẾU NHẬP KHO</h1>
            <div style="font-size: 11.5px; color: #64748b; margin-top: 3px;">(GOODS RECEIPT NOTE — QUY TRÌNH CANIFA V4)</div>
          </div>

          <!-- PARTNER & META -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; background: #f8fafc; padding: 10px 12px; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 12px;">
            <div>
              <div><strong>Nhà cung cấp:</strong> \${(order.supplier && order.supplier.name) || '—'}</div>
              <div><strong>Địa chỉ:</strong> \${(order.supplier && order.supplier.address) || '—'}</div>
              <div><strong>Điện thoại:</strong> \${(order.supplier && order.supplier.phone) || '—'}</div>
            </div>
            <div>
              <div><strong>Kho nhập:</strong> Kho xưởng Canifa</div>
              <div><strong>Số chứng từ kèm theo:</strong> \${order.reference || 'Hóa đơn / Phiếu xuất NCC'}</div>
              <div><strong>Ghi chú:</strong> \${order.note || 'Nhập kho theo kế hoạch V4'}</div>
            </div>
          </div>

          <!-- ITEMS TABLE -->
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11.5px;">
            <thead>
              <tr style="background: #f1f5f9;">
                <th style="border: 1px solid #cbd5e1; padding: 5px 6px; width: 35px; text-align: center;">STT</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 100px; text-align: left;">Mã SKU</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left;">Tên quy cách hàng hóa</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 6px; width: 50px; text-align: center;">ĐVT</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 70px; text-align: right;">SL nhận</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 95px; text-align: right;">Đơn giá</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 110px; text-align: right;">Thành tiền (₫)</th>
              </tr>
            </thead>
            <tbody>
              \${order.items.map((it, idx) => {
                const rowAmt = it.amount || (it.qty * it.price);
                return \`
                  <tr>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 6px; text-align: center;">\${idx + 1}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px; font-family: monospace; font-weight: 600;">\${it.sku}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px;">\${it.name}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 6px; text-align: center;">\${it.unit || 'Cái'}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px; text-align: right; font-weight: 600;">\${Number(it.qty).toLocaleString()}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px; text-align: right;">\${Number(it.price).toLocaleString()}₫</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px; text-align: right; font-weight: 600;">\${Number(rowAmt).toLocaleString()}₫</td>
                  </tr>
                \`;
              }).join('')}
              <tr style="background: #f8fafc; font-weight: 700;">
                <td colspan="4" style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right;">TỔNG CỘNG HÀNG NHẬP:</td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right;">\${totalQty.toLocaleString()}</td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px;"></td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right; color: #0284c7;">\${Number(subTotal).toLocaleString()}₫</td>
              </tr>
            </tbody>
          </table>

          <div style="margin-bottom: 14px; font-size: 12px;">
            <strong>Số tiền bằng chữ:</strong> <span style="font-style: italic;">\${words}</span>
          </div>

          <!-- SIGNATURES -->
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; text-align: center; margin-top: 18px; page-break-inside: avoid;">
            <div>
              <div style="font-weight: 700; font-size: 12px;">NGƯỜI LẬP PHIẾU</div>
              <div style="font-size: 11px; color: #64748b; font-style: italic;">(Ký, ghi rõ họ tên)</div>
              <div style="height: 45px;"></div>
              <div style="font-weight: 600; font-size: 12px;">\${order.creator || 'Thủ kho'}</div>
            </div>
            <div>
              <div style="font-weight: 700; font-size: 12px;">THỦ KHO NHẬN HÀNG</div>
              <div style="font-size: 11px; color: #64748b; font-style: italic;">(Ký, xác nhận vị trí kệ A-D)</div>
              <div style="height: 45px;"></div>
              <div style="font-weight: 600; font-size: 12px;">\${order.receiver || 'Thủ kho'}</div>
            </div>
            <div>
              <div style="font-weight: 700; font-size: 12px;">TRƯỞNG KHO DUYỆT</div>
              <div style="font-size: 11px; color: #64748b; font-style: italic;">(Ký và xác nhận nhập kho)</div>
              <div style="height: 45px;"></div>
              <div style="font-weight: 600; font-size: 12px;">\${order.approvedBy || 'Trưởng kho'}</div>
            </div>
          </div>
        </div>
      \`;
    }

    // In phiếu nhập kho chuẩn A4 (CanifaPrint)
    function printReceipt() {
      const st = CanifaStore.getState();
      const order = st.receiveOrders.find(o => o.code === currentDetailOrderCode);
      if (!order) {
        CanifaUI.showToast('Chưa chọn phiếu nhập để in!', true);
        return;
      }
      const html = buildReceiptPrintHtml(order);
      CanifaPrint.print(html);
    }

    function downloadReceiptPDF() {
      const st = CanifaStore.getState();
      const order = st.receiveOrders.find(o => o.code === currentDetailOrderCode);
      if (!order) {
        CanifaUI.showToast('Chưa chọn phiếu nhập để tải PDF!', true);
        return;
      }
      const html = buildReceiptPrintHtml(order);
      CanifaPrint.downloadPDF(html, \`\${order.code}.pdf\`);
    }

    function _old_printReceipt_unused() {
      const st = CanifaStore.getState();
      const order = st.receiveOrders.find(o => o.code === currentDetailOrderCode);
      if (!order) return;`;

html = html.replace(oldPrintReceiptFn, newPrintReceiptFn);

fs.writeFileSync(filePath, html, 'utf8');
console.log('Successfully updated stock_receiving.html');
