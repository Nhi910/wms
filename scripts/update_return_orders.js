const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'FE', 'return_orders.html');
let html = fs.readFileSync(filePath, 'utf8');

// 1. Update filter-bar to filter-bar-nowrap
html = html.replace(
  '<div class="filter-bar">',
  '<div class="filter-bar filter-bar-nowrap">'
);

// 2. Wrap return list card with card-table-wrapper
html = html.replace(
  '<div class="card">',
  '<div class="card card-table-wrapper" style="height:calc(100vh - 185px);display:flex;flex-direction:column;overflow:hidden;">'
);

// 3. Update table id
html = html.replace(
  '<table class="data-table">',
  '<table class="data-table" id="tableReturns">'
);

// 4. Update tabs to V4 PTH statuses
const oldTabs = `          <div class="tabs-bar">
            <div class="tab-item active" data-tab="all" onclick="switchReturnTab('all', this)">Tất cả</div>
            <div class="tab-item" data-tab="unreturned" onclick="switchReturnTab('unreturned', this)">Chưa hoàn hàng</div>
            <div class="tab-item" data-tab="completed" onclick="switchReturnTab('completed', this)">Đã hoàn trả</div>
            <div class="tab-item" data-tab="unrefunded" onclick="switchReturnTab('unrefunded', this)">Chưa nhận hoàn tiền</div>
            <div class="tab-item" data-tab="refunded" onclick="switchReturnTab('refunded', this)">Đã nhận hoàn tiền</div>
          </div>`;

const newTabs = `          <div class="tabs-bar">
            <div class="tab-item active" data-tab="all" onclick="switchReturnTab('all', this)">Tất cả</div>
            <div class="tab-item" data-tab="pending" onclick="switchReturnTab('pending', this)">Chờ duyệt</div>
            <div class="tab-item" data-tab="approved" onclick="switchReturnTab('approved', this)">Đã duyệt</div>
            <div class="tab-item" data-tab="completed" onclick="switchReturnTab('completed', this)">Đã trả hàng</div>
          </div>`;

html = html.replace(oldTabs, newTabs);

// 5. In viewReturnForm right column: Remove Chi nhánh trả and Tag (Image 2)
const oldFormBranchCard = `              <!-- Branch Card -->
              <div class="card">
                <div class="card-header">Chi nhánh trả</div>
                <div class="card-body">
                  <select id="selFormBranch" class="form-control">
                    <option value="Cửa hàng chính">Cửa hàng chính</option>
                    <option value="Kho Tổng Canifa - Văn Giang">Kho Tổng Canifa - Văn Giang</option>
                    <option value="Kho Phụ Liệu - Từ Sơn">Kho Phụ Liệu - Từ Sơn</option>
                  </select>
                </div>
              </div>`;
html = html.replace(oldFormBranchCard, '');

const oldFormTagCard = `              <!-- Tag Card -->
              <div class="card">
                <div class="card-header">
                  <span>Tag</span>
                  <a href="javascript:void(0)" style="font-size:12.5px;font-weight:400;" onclick="CanifaUI.showToast('Danh sách tag gợi ý: #trahang-ncc, #honghoc, #loisx, #choxuly')">Danh sách tag</a>
                </div>
                <div class="card-body">
                  <input type="text" id="inpFormTags" class="form-control" placeholder="Tìm kiếm hoặc thêm mới tag" />
                </div>
              </div>`;
html = html.replace(oldFormTagCard, '');

// Also remove boxFormRefundRadio in viewReturnForm
const oldFormRefundRadio = `                  <div id="boxFormRefundRadio" class="refund-option-box">
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                      <input type="radio" name="radFormRefund" value="refunded" />
                      <span>Đã nhận hoàn tiền</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                      <input type="radio" name="radFormRefund" value="unrefunded" checked />
                      <span>Nhận hoàn tiền sau</span>
                    </label>
                  </div>`;
html = html.replace(oldFormRefundRadio, '');

// 6. In viewReturnDetail right column: Remove Chi nhánh trả and Tag (Image 2)
const oldDetailBranchCard = `              <!-- Branch Card -->
              <div class="card">
                <div class="card-header">Chi nhánh trả</div>
                <div class="card-body">
                  <select id="selDetailBranch" class="form-control" disabled>
                    <option value="Cửa hàng chính">Cửa hàng chính</option>
                    <option value="Kho Tổng Canifa - Văn Giang">Kho Tổng Canifa - Văn Giang</option>
                  </select>
                </div>
              </div>`;
html = html.replace(oldDetailBranchCard, '');

const oldDetailTagCard = `              <!-- Tag Card -->
              <div class="card">
                <div class="card-header">
                  <span>Tag</span>
                  <a href="javascript:void(0)" style="font-size:12.5px;font-weight:400;" onclick="CanifaUI.showToast('Danh sách tag: #trahang-ncc, #honghoc, #loisx')">Danh sách tag</a>
                </div>
                <div class="card-body">
                  <input type="text" id="inpDetailTags" class="form-control" placeholder="Tìm kiếm hoặc thêm mới tag" onchange="saveDetailQuickInfo()" />
                </div>
              </div>`;
html = html.replace(oldDetailTagCard, '');

// 7. Add "Tải PDF" in viewReturnDetail action bar
html = html.replace(
  '<button class="btn btn-ghost" onclick="printReturn()"><i class="fa-solid fa-print"></i> In phiếu xuất trả NCC (A4)</button>',
  '<button class="btn btn-ghost" onclick="printReturn()"><i class="fa-solid fa-print"></i> In phiếu xuất trả NCC (A4)</button>\n          <button class="btn btn-ghost" onclick="downloadReturnPDF()"><i class="fa-solid fa-file-pdf" style="color:#e03131;"></i> Tải PDF</button>'
);

// 8. Update switchReturnTab and getFilteredReturns
const oldSwitchTab = `    function switchReturnTab(tabKey, el) {
      currentReturnTab = tabKey;
      document.querySelectorAll('.tabs-bar .tab-item').forEach(item => item.classList.remove('active'));
      if (el) el.classList.add('active');
      currentPage = 1;
      renderReturnList();
    }`;

const newSwitchTab = `    function switchReturnTab(tabKey, el) {
      currentReturnTab = tabKey;
      document.querySelectorAll('.tabs-bar .tab-item').forEach(item => item.classList.remove('active'));
      if (el) el.classList.add('active');
      currentPage = 1;
      renderReturnList();
    }`;

html = html.replace(oldSwitchTab, newSwitchTab);

const oldFilterReturns = `      return list.filter(r => {
        if (currentReturnTab === 'unreturned' && r.status !== 'pending' && r.status !== 'approved') return false;
        if (currentReturnTab === 'completed' && r.status !== 'completed') return false;
        if (currentReturnTab === 'unrefunded' && r.refundStatus !== 'unrefunded') return false;
        if (currentReturnTab === 'refunded' && r.refundStatus !== 'refunded') return false;`;

const newFilterReturns = `      return list.filter(r => {
        if (currentReturnTab === 'pending' && r.status !== 'pending') return false;
        if (currentReturnTab === 'approved' && r.status !== 'approved') return false;
        if (currentReturnTab === 'completed' && r.status !== 'completed') return false;`;

html = html.replace(oldFilterReturns, newFilterReturns);

// 9. Update renderReturnStatusBadge to V4 PTH statuses
const oldReturnStatusBadge = `    function renderReturnStatusBadge(status) {
      if (status === 'completed') return '<span class="badge-pill badge-completed">Đã trả hàng</span>';
      if (status === 'approved') return '<span class="badge-pill badge-approved">Đã duyệt - Chờ xuất trả</span>';
      if (status === 'cancelled') return '<span class="badge-pill badge-cancelled">Đã hủy</span>';
      return '<span class="badge-pill badge-pending">Chờ BGĐ duyệt</span>';
    }`;

const newReturnStatusBadge = `    function renderReturnStatusBadge(status) {
      if (status === 'completed') return '<span class="badge-pill badge-completed">Đã trả hàng</span>';
      if (status === 'approved') return '<span class="badge-pill badge-approved">Đã duyệt</span>';
      if (status === 'rejected') return '<span class="badge-pill badge-cancelled">Từ chối</span>';
      if (status === 'cancelled') return '<span class="badge-pill badge-cancelled">Đã hủy</span>';
      return '<span class="badge-pill badge-pending">Chờ duyệt</span>';
    }`;

html = html.replace(oldReturnStatusBadge, newReturnStatusBadge);

// 10. In renderReturnList: make row clickable & wire resizable/sortable table
const oldReturnThead = `      thead.innerHTML = \`<tr>
        <th style="width:38px;"><input type="checkbox" onchange="toggleSelectAllReturns(this.checked)" /></th>
        \${visibleCols.map(c => \`<th class="\${c.align === 'right' ? 'text-right' : ''}">\${c.label}</th>\`).join('')}
      </tr>\`;`;

const newReturnThead = `      thead.innerHTML = \`<tr>
        <th style="width:38px;" class="no-resize"><input type="checkbox" onclick="event.stopPropagation()" onchange="toggleSelectAllReturns(this.checked)" /></th>
        \${visibleCols.map(c => \`<th data-col="\${c.key}" class="\${c.align === 'right' ? 'text-right' : ''}">\${c.label}</th>\`).join('')}
      </tr>\`;`;

html = html.replace(oldReturnThead, newReturnThead);

const oldReturnRow = `          return \`<tr>
            <td><input type="checkbox" class="chk-ret-row" value="\${r.code}" /></td>
            \${cells}
          </tr>\`;
        }).join('');
      }`;

const newReturnRow = `          return \`<tr class="clickable-row" onclick="openReturnDetail('\${r.code}')" style="cursor:pointer;">
            <td onclick="event.stopPropagation()"><input type="checkbox" class="chk-ret-row" value="\${r.code}" onclick="event.stopPropagation()" /></td>
            \${cells}
          </tr>\`;
        }).join('');
      }

      CanifaUI.initResizableTable('#tableReturns');
      CanifaUI.initSortableTable('#tableReturns');`;

html = html.replace(oldReturnRow, newReturnRow);

// 11. Add downloadReturnPDF and buildReturnPrintHtml
const oldPrintReturnFn = `    function printReturn() {
      const st = CanifaStore.getState();
      const ord = (st.returnOrders || []).find(r => r.code === currentDetailReturnCode);
      if (!ord) {
        CanifaUI.showToast('Không tìm thấy thông tin đơn xuất trả NCC để in!', true);
        return;
      }`;

const newPrintReturnFn = `    function buildReturnPrintHtml(ord) {
      const sup = ord.supplier || {};
      const items = ord.items || [];
      const totalQty = items.reduce((s, i) => s + Number(i.qty || 0), 0);
      const subtotal = items.reduce((s, i) => s + (Number(i.qty || 0) * Number(i.price || 0)), 0);
      const vatRate = 0.10;
      const vatAmount = Math.round(subtotal * vatRate);
      const grandTotal = subtotal + vatAmount;
      const words = CanifaPrint.numberToWords(grandTotal);

      const rowsHtml = items.map((it, idx) => {
        const qty = Number(it.qty || 0);
        const price = Number(it.price || 0);
        const lineVat = Math.round(price * 0.1);
        const priceWithVat = price + lineVat;
        const lineTotal = qty * priceWithVat;
        const locInfo = it.location || 'Kệ E01-Lỗi';

        return \`
          <tr>
            <td style="border:1px solid #333;padding:4px 6px;text-align:center;">\${idx + 1}</td>
            <td style="border:1px solid #333;padding:4px 8px;font-family:monospace;font-weight:bold;">\${it.sku}</td>
            <td style="border:1px solid #333;padding:4px 8px;"><strong>\${it.name}</strong></td>
            <td style="border:1px solid #333;padding:4px 6px;text-align:center;">\${it.unit || 'Cái'}</td>
            <td style="border:1px solid #333;padding:4px 6px;text-align:center;font-size:11px;">\${locInfo}</td>
            <td style="border:1px solid #333;padding:4px 8px;text-align:right;">\${fmtMoney(price)}</td>
            <td style="border:1px solid #333;padding:4px 8px;text-align:right;">\${fmtMoney(lineVat)}</td>
            <td style="border:1px solid #333;padding:4px 8px;text-align:right;font-weight:600;">\${fmtMoney(priceWithVat)}</td>
            <td style="border:1px solid #333;padding:4px 6px;text-align:center;font-weight:bold;">\${qty}</td>
            <td style="border:1px solid #333;padding:4px 8px;text-align:right;font-weight:bold;">\${fmtMoney(lineTotal)}</td>
          </tr>
        \`;
      }).join('');

      return \`
        <div style="font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;font-size:12px;color:#111;line-height:1.45;">
          <!-- Header -->
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:12px;">
            <div>
              <div style="font-size:16px;font-weight:800;letter-spacing:0.5px;">CÔNG TY CỔ PHẦN CANIFA</div>
              <div style="font-size:11px;color:#333;">TỔNG KHO VẬN HÀNH TRUNG TÂM — PHỐ NỐI A, HƯNG YÊN</div>
            </div>
            <div style="text-align:right;font-size:11px;">
              <div>Số chứng từ: <strong style="font-size:13px;font-family:monospace;">\${ord.code}</strong></div>
              <div>Ngày lập: \${(ord.createdDate || '').split(' ')[0] || '15/10/2026'}</div>
            </div>
          </div>

          <!-- Document Title -->
          <div style="text-align:center;margin-bottom:12px;">
            <h2 style="margin:0 0 2px 0;font-size:17px;text-transform:uppercase;letter-spacing:0.5px;">PHIẾU XUẤT TRẢ HÀNG NHÀ CUNG CẤP</h2>
            <div style="font-style:italic;font-size:11px;color:#444;">(Xuất trả hàng lỗi từ Kệ E01 theo Quy trình Canifa V4)</div>
          </div>

          <!-- Metadata Box -->
          <div style="border:1px solid #bbb;border-radius:4px;padding:8px 10px;margin-bottom:12px;background:#fcfcfc;font-size:11.5px;">
            <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:6px 14px;">
              <div><strong>Nhà cung cấp nhận hàng:</strong> \${sup.name || '---'}</div>
              <div><strong>Mã NCC:</strong> \${sup.id || sup.code || 'NCC-DEFAULT'}</div>
              <div><strong>Địa chỉ:</strong> \${sup.address || 'Hà Nội, Việt Nam'}</div>
              <div><strong>Điện thoại:</strong> \${sup.phone || '0988.xxx.xxx'}</div>
              <div><strong>Kho xuất trả:</strong> Kho xưởng Canifa (Kệ E01)</div>
              <div><strong>Số chứng từ gốc:</strong> \${ord.originalOrderCode || 'Phiếu nhập gốc'}</div>
            </div>
          </div>

          <!-- Items Table -->
          <table style="width:100%;border-collapse:collapse;margin-bottom:12px;font-size:11.5px;">
            <thead>
              <tr style="background:#f2f4f7;">
                <th style="border:1px solid #333;padding:4px;width:30px;text-align:center;">STT</th>
                <th style="border:1px solid #333;padding:4px;width:90px;text-align:left;">Mã SKU</th>
                <th style="border:1px solid #333;padding:4px;text-align:left;">Tên quy cách sản phẩm</th>
                <th style="border:1px solid #333;padding:4px;width:45px;text-align:center;">ĐVT</th>
                <th style="border:1px solid #333;padding:4px;width:75px;text-align:center;">Vị trí xuất</th>
                <th style="border:1px solid #333;padding:4px;width:80px;text-align:right;">Đơn giá</th>
                <th style="border:1px solid #333;padding:4px;width:70px;text-align:right;">VAT (10%)</th>
                <th style="border:1px solid #333;padding:4px;width:85px;text-align:right;">Giá gồm VAT</th>
                <th style="border:1px solid #333;padding:4px;width:55px;text-align:center;">SL trả</th>
                <th style="border:1px solid #333;padding:4px;width:95px;text-align:right;">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              \${rowsHtml}
              <tr style="font-weight:bold;background:#fafafa;">
                <td colspan="8" style="border:1px solid #333;padding:5px 8px;text-align:right;">TỔNG CỘNG TIỀN HÀNG XUẤT TRẢ (GỒM VAT):</td>
                <td style="border:1px solid #333;padding:5px 4px;text-align:center;">\${totalQty}</td>
                <td style="border:1px solid #333;padding:5px 8px;text-align:right;">\${fmtMoney(grandTotal)}</td>
              </tr>
            </tbody>
          </table>

          <div style="font-size:12px;margin-bottom:12px;">
            <strong>Số tiền viết bằng chữ:</strong> <span style="font-style:italic;">\${words}.</span>
          </div>

          <!-- Signatures -->
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;text-align:center;margin-top:16px;page-break-inside:avoid;">
            <div>
              <div style="font-weight:bold;font-size:12px;">NGƯỜI LẬP PHIẾU</div>
              <div style="font-size:10px;color:#666;font-style:italic;">(Ký & ghi rõ họ tên)</div>
              <div style="height:42px;"></div>
              <div style="font-weight:600;font-size:12px;">\${ord.creator || 'Thủ kho'}</div>
            </div>
            <div>
              <div style="font-weight:bold;font-size:12px;">ĐẠI DIỆN NHÀ CUNG CẤP</div>
              <div style="font-size:10px;color:#666;font-style:italic;">(Ký xác nhận nhận lại hàng)</div>
              <div style="height:42px;"></div>
              <div style="font-weight:600;font-size:12px;">Đại diện NCC</div>
            </div>
            <div>
              <div style="font-weight:bold;font-size:12px;">GIÁM ĐỐC / TRƯỞNG KHO DUYỆT</div>
              <div style="font-size:10px;color:#666;font-style:italic;">(Ký, ghi rõ họ tên)</div>
              <div style="height:42px;"></div>
              <div style="font-weight:600;font-size:12px;">\${ord.approvedBy || 'Trưởng kho'}</div>
            </div>
          </div>
        </div>
      \`;
    }

    function printReturn() {
      const st = CanifaStore.getState();
      const ord = (st.returnOrders || []).find(r => r.code === currentDetailReturnCode);
      if (!ord) {
        CanifaUI.showToast('Không tìm thấy thông tin đơn xuất trả NCC để in!', true);
        return;
      }
      const printHtml = buildReturnPrintHtml(ord);
      CanifaPrint.print(printHtml);
    }

    function downloadReturnPDF() {
      const st = CanifaStore.getState();
      const ord = (st.returnOrders || []).find(r => r.code === currentDetailReturnCode);
      if (!ord) {
        CanifaUI.showToast('Không tìm thấy thông tin đơn xuất trả NCC để tải PDF!', true);
        return;
      }
      const printHtml = buildReturnPrintHtml(ord);
      CanifaPrint.downloadPDF(printHtml, \`\${ord.code}.pdf\`);
    }

    function _old_printReturn_unused() {
      const st = CanifaStore.getState();
      const ord = (st.returnOrders || []).find(r => r.code === currentDetailReturnCode);
      if (!ord) {
        CanifaUI.showToast('Không tìm thấy thông tin đơn xuất trả NCC để in!', true);
        return;
      }`;

html = html.replace(oldPrintReturnFn, newPrintReturnFn);

fs.writeFileSync(filePath, html, 'utf8');
console.log('Successfully updated return_orders.html');
