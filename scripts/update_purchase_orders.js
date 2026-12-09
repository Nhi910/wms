const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'FE', 'purchase_orders.html');
let html = fs.readFileSync(filePath, 'utf8');

// 1. Update filter-bar to filter-bar-nowrap
html = html.replace(
  '<div class="filter-bar">',
  '<div class="filter-bar filter-bar-nowrap">'
);

// 2. Update card-table-wrapper height
html = html.replace(
  '<div class="card-table-wrapper">',
  '<div class="card-table-wrapper" style="height: calc(100vh - 185px); display: flex; flex-direction: column; overflow: hidden;">'
);

// 3. Update tabs-header to V4 statuses
const oldTabs = `          <div class="tabs-header">
            <div class="tab-item active" id="tabPoAll" onclick="setPOTab('all')">Tất cả</div>
            <div class="tab-item" id="tabPoDraft" onclick="setPOTab('draft')">Đơn nháp</div>
            <div class="tab-item" id="tabPoPending" onclick="setPOTab('pending')">Chờ nhập</div>
            <div class="tab-item" id="tabPoPartial" onclick="setPOTab('partial')">Nhập một phần</div>
          </div>`;

const newTabs = `          <div class="tabs-header">
            <div class="tab-item active" id="tabPoAll" onclick="setPOTab('all')">Tất cả</div>
            <div class="tab-item" id="tabPoPending" onclick="setPOTab('pending')">Chờ duyệt</div>
            <div class="tab-item" id="tabPoApproved" onclick="setPOTab('approved')">Đã duyệt</div>
            <div class="tab-item" id="tabPoPartial" onclick="setPOTab('partial')">Nhận một phần</div>
            <div class="tab-item" id="tabPoCompleted" onclick="setPOTab('completed')">Hoàn thành</div>
          </div>`;

html = html.replace(oldTabs, newTabs);

// 4. Update filter dropdown statuses
const oldStatusDropdown = `              <div class="checkbox-list-col">
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="draft"> <span>Đơn nháp</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="pending"> <span>Chờ nhập</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="partial"> <span>Nhập một phần</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="completed"> <span>Nhập toàn bộ</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="cancelled"> <span>Đã hủy</span></label>
              </div>`;

const newStatusDropdown = `              <div class="checkbox-list-col">
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="pending"> <span>Chờ duyệt</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="approved"> <span>Đã duyệt</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="partial"> <span>Nhận một phần</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="completed"> <span>Hoàn thành</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="rejected"> <span>Từ chối</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="cancelled"> <span>Đã hủy</span></label>
                <label class="checkbox-label"><input type="checkbox" name="f_po_st" value="closed"> <span>Đã đóng</span></label>
              </div>`;

html = html.replace(oldStatusDropdown, newStatusDropdown);

// 5. Add "Tải PDF" button next to "In đơn mua" in viewPODetail
const oldPrintBtn = `            <button class="btn-tool-link" onclick="printCurrentPO()">
              <i class="fa-solid fa-print"></i><span>In đơn mua</span>
            </button>`;

const newPrintBtn = `            <button class="btn-tool-link" onclick="printCurrentPO()">
              <i class="fa-solid fa-print"></i><span>In đơn mua (A4)</span>
            </button>
            <button class="btn-tool-link" onclick="downloadCurrentPOPDF()">
              <i class="fa-solid fa-file-pdf" style="color: #e03131;"></i><span>Tải PDF</span>
            </button>`;

html = html.replace(oldPrintBtn, newPrintBtn);

// 6. Update setPOTab function
const oldSetPOTab = `    function setPOTab(tab) {
      poTab = tab;
      ['tabPoAll', 'tabPoDraft', 'tabPoPending', 'tabPoPartial'].forEach(id => document.getElementById(id).classList.remove('active'));
      if (tab === 'all') document.getElementById('tabPoAll').classList.add('active');
      if (tab === 'draft') document.getElementById('tabPoDraft').classList.add('active');
      if (tab === 'pending') document.getElementById('tabPoPending').classList.add('active');
      if (tab === 'partial') document.getElementById('tabPoPartial').classList.add('active');
      poPage = 1;
      renderPOTable();
    }`;

const newSetPOTab = `    function setPOTab(tab) {
      poTab = tab;
      ['tabPoAll', 'tabPoPending', 'tabPoApproved', 'tabPoPartial', 'tabPoCompleted'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('active');
      });
      if (tab === 'all' && document.getElementById('tabPoAll')) document.getElementById('tabPoAll').classList.add('active');
      if (tab === 'pending' && document.getElementById('tabPoPending')) document.getElementById('tabPoPending').classList.add('active');
      if (tab === 'approved' && document.getElementById('tabPoApproved')) document.getElementById('tabPoApproved').classList.add('active');
      if (tab === 'partial' && document.getElementById('tabPoPartial')) document.getElementById('tabPoPartial').classList.add('active');
      if (tab === 'completed' && document.getElementById('tabPoCompleted')) document.getElementById('tabPoCompleted').classList.add('active');
      poPage = 1;
      renderPOTable();
    }`;

html = html.replace(oldSetPOTab, newSetPOTab);

// 7. Update renderPOTable header and rows
const oldHeader = `      document.getElementById('poTableHeaderRow').innerHTML = \`
        <th style="width: 36px; text-align: center;">
          <i class="fa-solid fa-gear" style="color: var(--text-placeholder); cursor: pointer;" onclick="openPOColModal()"></i>
        </th>
        \${activePOCols.map(c => \`<th style="text-align:\${(c.key === 'totalQty' || c.key === 'totalAmount') ? 'right' : 'left'};">\${c.label}</th>\`).join('')}
      \`;`;

const newHeader = `      document.getElementById('poTableHeaderRow').innerHTML = \`
        <th style="width: 36px; text-align: center;" class="no-resize">
          <i class="fa-solid fa-gear" style="color: var(--text-placeholder); cursor: pointer;" onclick="openPOColModal()"></i>
        </th>
        \${activePOCols.map(c => \`<th data-col="\${c.key}" style="text-align:\${(c.key === 'totalQty' || c.key === 'totalAmount') ? 'right' : 'left'};">\${c.label}</th>\`).join('')}
      \`;`;

html = html.replace(oldHeader, newHeader);

// Update badgeMap to full V4 statuses
const oldBadgeMap = `      const badgeMap = {
        draft: '<span class="badge-status badge-draft">Đơn nháp</span>',
        pending: '<span class="badge-status badge-pending">Chờ nhập</span>',
        partial: '<span class="badge-status badge-partial">Nhập một phần</span>',
        completed: '<span class="badge-status badge-completed">Nhập toàn bộ</span>',
        cancelled: '<span class="badge-status badge-cancelled">Đã hủy</span>'
      };`;

const newBadgeMap = `      const badgeMap = {
        pending: '<span class="badge-status badge-pending">Chờ duyệt</span>',
        approved: '<span class="badge-status badge-completed">Đã duyệt</span>',
        partial: '<span class="badge-status badge-partial">Nhận một phần</span>',
        completed: '<span class="badge-status badge-completed">Hoàn thành</span>',
        rejected: '<span class="badge-status badge-cancelled">Từ chối</span>',
        cancelled: '<span class="badge-status badge-cancelled">Đã hủy</span>',
        closed: '<span class="badge-status badge-draft">Đã đóng</span>'
      };`;

html = html.replace(oldBadgeMap, newBadgeMap);

// Update row mapping to make entire row clickable
const oldRowMap = `          return \`<tr>\${tds}</tr>\`;
        }).join('');
      }`;

const newRowMap = `          return \`<tr class="clickable-row" onclick="openPODetail('\${po.code}')" style="cursor:pointer;">\${tds}</tr>\`;
        }).join('');
      }

      CanifaUI.initResizableTable('#tablePO');
      CanifaUI.initSortableTable('#tablePO');`;

html = html.replace(oldRowMap, newRowMap);

// 8. Add downloadCurrentPOPDF function and buildPOPrintHtml
const oldPrintCurrentPO = `    function printCurrentPO() {
      const po = window.currentPODetailData;`;

const newPrintWithPDF = `    function buildPOPrintHtml(po) {
      const st = CanifaStore.getState();
      const sup = (st.suppliers || []).find(s => s.name === po.supplierName || s.id === po.supplierId) || {};

      let subtotal = 0;
      const rowsHtml = (po.items || []).map((it, idx) => {
        const ordQty = Number(it.qty || 0);
        const unitPrice = Number(it.price || 0);
        const lineAmt = ordQty * unitPrice;
        subtotal += lineAmt;
        return \`
          <tr>
            <td style="text-align:center;">\${idx + 1}</td>
            <td><b>\${it.name}</b><br><span style="font-size:11.5px;color:#333;">SKU: \${it.sku}</span></td>
            <td style="text-align:center;">\${it.unit || 'Cái'}</td>
            <td style="text-align:center;font-weight:bold;">\${ordQty.toLocaleString()}</td>
            <td style="text-align:right;">\${unitPrice.toLocaleString()} ₫</td>
            <td style="text-align:right;font-weight:bold;">\${lineAmt.toLocaleString()} ₫</td>
          </tr>
        \`;
      }).join('');

      const vat = Math.round(subtotal * 0.10);
      const grandTotal = subtotal + vat;

      return \`
        <div class="print-header">
          <div class="print-company-info">
            <div class="print-company-name">CÔNG TY CỔ PHẦN CANIFA</div>
            <div>Địa chỉ: Số 25 Bà Triệu, Tràng Tiền, Hoàn Kiếm, Hà Nội</div>
            <div>Mã số thuế: 0101166457 | Hotline: 1800 6061 | Website: canifa.com</div>
          </div>
          <div style="text-align:right;font-size:12px;">
            <div><b>Mã đơn mua:</b> <span style="font-size:14px;color:#000;">\${po.code}</span></div>
            <div>Ngày đặt: \${po.createdDate || new Date().toLocaleDateString('vi-VN')}</div>
            <div>Dự kiến nhận: \${po.expectedDate || 'Theo thỏa thuận'}</div>
          </div>
        </div>

        <div class="print-doc-title">ĐƠN ĐẶT HÀNG MUA (PURCHASE ORDER)</div>
        <div class="print-doc-meta">Áp dụng giao nhận theo Quy trình quản lý kho Canifa WMS V4</div>

        <div class="print-info-grid">
          <div>
            <div class="print-info-row"><span class="print-info-label">Nhà cung cấp:</span> <b>\${po.supplierName || '—'}</b></div>
            <div class="print-info-row"><span class="print-info-label">Người liên hệ:</span> <span>\${sup.contactPerson || 'Phòng Kinh Doanh'}</span></div>
            <div class="print-info-row"><span class="print-info-label">Điện thoại:</span> <span>\${sup.phone || '—'}</span></div>
            <div class="print-info-row"><span class="print-info-label">Địa chỉ:</span> <span>\${sup.address || '—'}</span></div>
          </div>
          <div>
            <div class="print-info-row"><span class="print-info-label">Kho nhận hàng:</span> <span>Kho Trung Tâm Canifa</span></div>
            <div class="print-info-row"><span class="print-info-label">Địa điểm giao:</span> <span>KCN Tân Quang, Văn Lâm, Hưng Yên</span></div>
            <div class="print-info-row"><span class="print-info-label">Người lập đơn:</span> <span>\${po.creator || '—'}</span></div>
            <div class="print-info-row"><span class="print-info-label">Người duyệt:</span> <span>\${po.approvedBy || 'Đã duyệt'}</span></div>
          </div>
        </div>

        <table class="print-table">
          <thead>
            <tr>
              <th style="width:40px;">STT</th>
              <th>Tên hàng hóa / Mã SKU</th>
              <th style="width:70px;">ĐVT</th>
              <th style="width:80px;">Số lượng</th>
              <th style="width:110px;">Đơn giá mua (chưa thuế)</th>
              <th style="width:130px;">Thành tiền (chưa thuế)</th>
            </tr>
          </thead>
          <tbody>
            \${rowsHtml}
          </tbody>
        </table>

        <div class="print-totals">
          <table>
            <tr>
              <td>Cộng tiền hàng (chưa thuế):</td>
              <td style="text-align:right;font-weight:600;">\${subtotal.toLocaleString()} ₫</td>
            </tr>
            <tr>
              <td>Thuế giá trị gia tăng (VAT 10%):</td>
              <td style="text-align:right;font-weight:600;">\${vat.toLocaleString()} ₫</td>
            </tr>
            <tr class="grand-total">
              <td>TỔNG CỘNG THANH TOÁN (GỒM VAT):</td>
              <td style="text-align:right;font-size:15px;">\${grandTotal.toLocaleString()} ₫</td>
            </tr>
          </table>
        </div>

        <div class="print-amount-words">
          <b>Số tiền viết bằng chữ:</b> \${CanifaPrint.numberToWords(grandTotal)}.
        </div>

        <div class="print-terms">
          <b>Điều khoản thực hiện:</b>
          <br>1. Nhà cung cấp giao hàng đúng quy cách, chủng loại và ngày dự kiến cam kết.
          <br>2. Hàng hóa phải kèm theo Phiếu giao nhận và Hóa đơn tài chính hợp lệ.
          <br>3. Mọi trường hợp thay đổi số lượng hoặc thời gian giao phải thông báo trước bằng văn bản cho Canifa.
        </div>

        <div class="print-signatures">
          <div class="print-sig-col">
            <div class="print-sig-title">ĐẠI DIỆN NHÀ CUNG CẤP</div>
            <div class="print-sig-name">(Ký, ghi rõ họ tên và đóng dấu)</div>
          </div>
          <div class="print-sig-col">
            <div class="print-sig-title">KẾ TOÁN TRƯỞNG</div>
            <div class="print-sig-name">(Ký và ghi rõ họ tên)</div>
          </div>
          <div class="print-sig-col">
            <div class="print-sig-title">GIÁM ĐỐC / NGƯỜI DUYỆT</div>
            <div class="print-sig-name">\${po.approvedBy || '(Ký và ghi rõ họ tên)'}</div>
          </div>
        </div>
      \`;
    }

    function printCurrentPO() {
      const po = window.currentPODetailData;
      if (!po) {
        CanifaUI.showToast('Chưa có dữ liệu đơn mua để in!', true);
        return;
      }
      const printHtml = buildPOPrintHtml(po);
      CanifaPrint.print(printHtml);
    }

    function downloadCurrentPOPDF() {
      const po = window.currentPODetailData;
      if (!po) {
        CanifaUI.showToast('Chưa có dữ liệu đơn mua để tải PDF!', true);
        return;
      }
      const printHtml = buildPOPrintHtml(po);
      CanifaPrint.downloadPDF(printHtml, \`\${po.code}.pdf\`);
    }

    function _old_printCurrentPO_unused() {
      const po = window.currentPODetailData;`;

html = html.replace(oldPrintCurrentPO, newPrintWithPDF);

fs.writeFileSync(filePath, html, 'utf8');
console.log('Successfully updated purchase_orders.html');
