const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'FE', 'internal_export.html');
let html = fs.readFileSync(filePath, 'utf8');

// 1. Update filter-bar to filter-bar-nowrap
html = html.replace(
  '<div class="filter-bar">',
  '<div class="filter-bar filter-bar-nowrap">'
);

// 2. Wrap export list in card-table-wrapper with fixed height and in-card scroll
html = html.replace(
  '<div class="card" style="margin-bottom:0;border-radius:8px 8px 0 0;">',
  '<div class="card card-table-wrapper" style="margin-bottom:0;border-radius:8px;height:calc(100vh - 185px);display:flex;flex-direction:column;overflow:hidden;">'
);

// 3. Remove BOM button from header of viewExportForm
const oldBomBtn = `            <div>
              <button class="btn btn-sm" style="border-color:#0088ff;color:#0088ff;" onclick="openSelectBOMModal()">
                <i class="fa-solid fa-wand-magic-sparkles"></i> Nạp định mức từ Lệnh sản xuất (BOM)
              </button>
            </div>`;
html = html.replace(oldBomBtn, '<div></div>');

// 4. Remove popover BOM item
const oldPopoverBom = `          <div class="popover-item" onclick="openSelectBOMModal()">
            <span><i class="fa-solid fa-industry" style="color:#0ca678;width:18px;"></i> Tạo theo Lệnh sản xuất (BOM)</span>
          </div>`;
html = html.replace(oldPopoverBom, '');

// 5. In viewExportForm right column: Clean up fields per Image 3
// Remove Chi nhánh kho xuất, Mã tham chiếu / LSX, and Tag
const oldExportTypeSelect = `                  <div class="form-group">
                    <label class="form-label">Loại xuất kho nội bộ <span style="color:#ef4444;">*</span></label>
                    <select id="selFormExportType" class="form-control">
                      <option value="production_issue">Cấp phát sản xuất (Xưởng cắt / Chuyền may)</option>
                      <option value="internal_transfer">Điều chuyển nội bộ / Cửa hàng Canifa</option>
                      <option value="qc_sample">Xuất mẫu kiểm định QC / R&D</option>
                      <option value="scrap_writeoff">Xuất hủy / Thanh lý hàng lỗi hỏng</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Chi nhánh kho xuất <span style="color:#ef4444;">*</span></label>
                    <select id="selFormBranch" class="form-control">
                      <option value="Cửa hàng chính">Cửa hàng chính</option>
                      <option value="Kho Tổng Canifa - Văn Giang">Kho Tổng Canifa - Văn Giang</option>
                      <option value="Kho Phụ Liệu - Từ Sơn">Kho Phụ Liệu - Từ Sơn</option>
                    </select>
                  </div>
                  <div class="form-group" id="grpFormExportCode">
                    <label class="form-label">Mã phiếu xuất</label>
                    <input type="text" id="inpFormExportCode" class="form-control" placeholder="Để trống tự sinh (VD: ISS00031)" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Mã tham chiếu / Lệnh sản xuất (LSX)</label>
                    <input type="text" id="inpFormRefCode" class="form-control" placeholder="VD: LSX-2026-109 hoặc DC-SR-105" />
                  </div>`;

const newExportTypeSelect = `                  <div class="form-group">
                    <label class="form-label">Bộ phận nhận hàng nội bộ <span style="color:#ef4444;">*</span></label>
                    <select id="selFormExportType" class="form-control">
                      <option value="business">Bộ phận Kinh doanh</option>
                      <option value="marketing">Bộ phận Marketing</option>
                      <option value="qc">Bộ phận Kiểm định chất lượng (QC)</option>
                    </select>
                  </div>
                  <div class="form-group" id="grpFormExportCode">
                    <label class="form-label">Mã phiếu xuất</label>
                    <input type="text" id="inpFormExportCode" class="form-control" placeholder="Để trống tự sinh (VD: ISS00031)" />
                  </div>`;

html = html.replace(oldExportTypeSelect, newExportTypeSelect);

// Remove Tag Card in viewExportForm
const oldFormTagCard = `              <!-- Tag Card -->
              <div class="card">
                <div class="card-header">
                  <span>Tag</span>
                  <a href="javascript:void(0)" style="font-size:12.5px;font-weight:400;" onclick="CanifaUI.showToast('Tag gợi ý: #capphat-sx, #dieuchuyen, #qc-sample, #thanhly')">Danh sách tag</a>
                </div>
                <div class="card-body">
                  <input type="text" id="inpFormTags" class="form-control" placeholder="Tìm kiếm hoặc thêm mới tag" />
                </div>
              </div>`;

html = html.replace(oldFormTagCard, '');

// 6. In viewExportDetail right column: Clean up per Image 3
const oldDetailMeta = `                  <div style="display:flex;justify-content:space-between;"><span>Chi nhánh xuất:</span><strong id="lblDetailBranch">Cửa hàng chính</strong></div>
                  <div style="display:flex;justify-content:space-between;"><span>Loại nghiệp vụ:</span><strong id="lblDetailType">Cấp phát sản xuất</strong></div>
                  <div style="display:flex;justify-content:space-between;"><span>Mã tham chiếu / LSX:</span><strong id="lblDetailRef" style="color:#0088ff;">LSX-2026-108</strong></div>`;

const newDetailMeta = `                  <div style="display:flex;justify-content:space-between;"><span>Mục đích xuất:</span><strong id="lblDetailType">Xuất nội bộ</strong></div>`;

html = html.replace(oldDetailMeta, newDetailMeta);

// Remove Tag Card in viewExportDetail
const oldDetailTagCard = `              <!-- Tag Card -->
              <div class="card">
                <div class="card-header">
                  <span>Tag</span>
                  <a href="javascript:void(0)" style="font-size:12.5px;font-weight:400;" onclick="CanifaUI.showToast('Tag: #capphat-sx, #dieuchuyen, #qc-sample')">Danh sách tag</a>
                </div>
                <div class="card-body">
                  <input type="text" id="inpDetailTags" class="form-control" onchange="saveDetailQuickInfo()" />
                </div>
              </div>`;

html = html.replace(oldDetailTagCard, '');

// 7. Add "Tải PDF" in boxDetailTopActions
html = html.replace(
  '<button class="btn btn-ghost" onclick="printIssue()"><i class="fa-solid fa-print"></i> In phiếu xuất A4</button>',
  '<button class="btn btn-ghost" onclick="printIssue()"><i class="fa-solid fa-print"></i> In phiếu xuất A4</button>\n          <button class="btn btn-ghost" onclick="downloadIssuePDF()"><i class="fa-solid fa-file-pdf" style="color:#e03131;"></i> Tải PDF</button>'
);

// 8. Fix horizontal overflow in viewExportForm
html = html.replace(
  '<div class="grid-2col">',
  '<div class="grid-2col" style="max-width:100%;box-sizing:border-box;">'
);
html = html.replace(
  '<div class="detail-container">',
  '<div class="detail-container" style="max-width:100%;box-sizing:border-box;overflow-x:hidden;">'
);

// 9. Update renderExportStatusBadge to V4 PX statuses
const oldStatusBadgeFn = `    function renderExportStatusBadge(status) {
      if (status === 'completed') return '<span class="badge-pill badge-completed">Đã xuất kho</span>';
      if (status === 'approved') return '<span class="badge-pill badge-approved">Đã duyệt - Chờ xuất</span>';
      if (status === 'cancelled') return '<span class="badge-pill badge-cancelled">Đã hủy</span>';
      return '<span class="badge-pill badge-pending">Chờ duyệt</span>';
    }`;

const newStatusBadgeFn = `    function renderExportStatusBadge(status) {
      if (status === 'completed') return '<span class="badge-pill badge-completed">Đã xuất</span>';
      if (status === 'approved') return '<span class="badge-pill badge-approved">Đã duyệt</span>';
      if (status === 'rejected') return '<span class="badge-pill badge-cancelled">Từ chối</span>';
      if (status === 'cancelled') return '<span class="badge-pill badge-cancelled">Đã hủy</span>';
      return '<span class="badge-pill badge-pending">Chờ duyệt</span>';
    }`;

html = html.replace(oldStatusBadgeFn, newStatusBadgeFn);

// 10. In renderExportList: make row clickable & wire resizable/sortable table
const oldTheadMapping = `      thead.innerHTML = \`<tr>
        <th style="width:38px;"><input type="checkbox" onchange="document.querySelectorAll('.chk-exp-row').forEach(el=>el.checked=this.checked)" /></th>
        \${visibleCols.map(c => \`<th class="\${c.align === 'right' ? 'text-right' : ''}">\${c.label}</th>\`).join('')}
      </tr>\`;`;

const newTheadMapping = `      thead.innerHTML = \`<tr>
        <th style="width:38px;" class="no-resize"><input type="checkbox" onclick="event.stopPropagation()" onchange="document.querySelectorAll('.chk-exp-row').forEach(el=>el.checked=this.checked)" /></th>
        \${visibleCols.map(c => \`<th data-col="\${c.key}" class="\${c.align === 'right' ? 'text-right' : ''}">\${c.label}</th>\`).join('')}
      </tr>\`;`;

html = html.replace(oldTheadMapping, newTheadMapping);

const oldRowReturn = `          return \`<tr>
            <td><input type="checkbox" class="chk-exp-row" value="\${r.code}" /></td>
            \${cells}
          </tr>\`;
        }).join('');
      }`;

const newRowReturn = `          return \`<tr class="clickable-row" onclick="openExportDetail('\${r.code}')" style="cursor:pointer;">
            <td onclick="event.stopPropagation()"><input type="checkbox" class="chk-exp-row" value="\${r.code}" onclick="event.stopPropagation()" /></td>
            \${cells}
          </tr>\`;
        }).join('');
      }

      CanifaUI.initResizableTable('#tblExportList');
      CanifaUI.initSortableTable('#tblExportList');`;

html = html.replace(oldRowReturn, newRowReturn);

// 11. Add downloadIssuePDF and buildIssuePrintHtml
const oldPrintIssueFn = `    function printIssue() {
      const st = CanifaStore.getState();
      const ord = (st.internalExports || []).find(x => x.code === currentDetailExportCode);
      if (!ord) return;`;

const newPrintIssueFn = `    function buildIssuePrintHtml(ord) {
      const dep = ord.department || {};
      const totalQty = (ord.items || []).reduce((s, it) => s + Number(it.qty || 0), 0);
      const goodsVal = (ord.items || []).reduce((s, it) => s + (Number(it.qty || 0) * Number(it.unitCost || 0)), 0);
      const totalAmt = ord.totalAmount || goodsVal;
      const dateStr = (ord.createdDate || '').split(' ')[0] || '15/10/2026';
      const expDateStr = (ord.exportedDate || ord.createdDate || '').split(' ')[0] || '15/10/2026';
      const words = CanifaPrint.numberToWords(totalAmt);

      return \`
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; line-height: 1.45; font-size: 12.5px;">
          <!-- HEADER -->
          <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 12px;">
            <div>
              <div style="font-size: 18px; font-weight: 800; letter-spacing: 0.5px; color: #000;">CANIFA WMS</div>
              <div style="font-size: 11.5px; color: #475569;">CÔNG TY CỔ PHẦN THƯƠNG MẠI & DỊCH VỤ HOÀNG DƯƠNG (CANIFA)</div>
              <div style="font-size: 11.5px; color: #475569;">Kho xuất: Kho xưởng Canifa</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 14px; font-weight: 700;">Số PX: <span style="font-family: monospace;">\${ord.code}</span></div>
              <div style="font-size: 11.5px; color: #475569;">Ngày lập: \${dateStr}</div>
              <div style="font-size: 11.5px; color: #475569;">Ngày xuất kho: \${expDateStr}</div>
            </div>
          </div>

          <!-- TITLE -->
          <div style="text-align: center; margin-bottom: 12px;">
            <h1 style="margin: 0; font-size: 18px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">PHIẾU XUẤT KHO NỘI BỘ</h1>
            <div style="font-size: 11.5px; color: #64748b; margin-top: 3px;">(QUY TRÌNH XUẤT NỘI BỘ CANIFA V4)</div>
          </div>

          <!-- PARTNER & META -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; background: #f8fafc; padding: 10px 12px; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 12px;">
            <div>
              <div><strong>Bộ phận nhận hàng:</strong> \${dep.name || 'Bộ phận nội bộ'} (\${dep.code || ''})</div>
              <div><strong>Người nhận bàn giao:</strong> \${dep.manager || 'Đại diện bộ phận'}</div>
              <div><strong>Địa điểm giao nhận:</strong> Tại kho Canifa</div>
            </div>
            <div>
              <div><strong>Lý do xuất kho:</strong> \${ord.reason || 'Xuất phục vụ hoạt động nội bộ'}</div>
              <div><strong>Người lập phiếu:</strong> \${ord.creator || 'Thủ kho'}</div>
              <div><strong>Thủ kho xuất:</strong> \${ord.warehouseHandler || 'Thủ kho'}</div>
            </div>
          </div>

          <!-- ITEMS TABLE -->
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11.5px;">
            <thead>
              <tr style="background: #f1f5f9;">
                <th style="border: 1px solid #cbd5e1; padding: 5px 6px; width: 35px; text-align: center;">STT</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 100px; text-align: left;">Mã SKU</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left;">Tên hàng hóa / Quy cách</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 6px; width: 50px; text-align: center;">ĐVT</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 100px; text-align: left;">Vị trí kệ lấy</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 70px; text-align: right;">SL xuất</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 95px; text-align: right;">Đơn giá vốn</th>
                <th style="border: 1px solid #cbd5e1; padding: 5px 8px; width: 110px; text-align: right;">Thành tiền (₫)</th>
              </tr>
            </thead>
            <tbody>
              \${(ord.items || []).map((it, idx) => {
                const rowAmt = (it.qty || 0) * (it.unitCost || 0);
                return \`
                  <tr>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 6px; text-align: center;">\${idx + 1}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px; font-family: monospace; font-weight: 600;">\${it.sku}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px;">\${it.name}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 6px; text-align: center;">\${it.unit || 'Cái'}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px;">\${it.location || 'A01'}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px; text-align: right; font-weight: 600;">\${Number(it.qty).toLocaleString()}</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px; text-align: right;">\${Number(it.unitCost).toLocaleString()}₫</td>
                    <td style="border: 1px solid #cbd5e1; padding: 4px 8px; text-align: right; font-weight: 600;">\${Number(rowAmt).toLocaleString()}₫</td>
                  </tr>
                \`;
              }).join('')}
              <tr style="background: #f8fafc; font-weight: 700;">
                <td colspan="5" style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right;">TỔNG CỘNG HÀNG XUẤT:</td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right;">\${totalQty.toLocaleString()}</td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px;"></td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right; color: #0284c7;">\${Number(totalAmt).toLocaleString()}₫</td>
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
              <div style="font-weight: 600; font-size: 12px;">\${ord.creator || 'Thủ kho'}</div>
            </div>
            <div>
              <div style="font-weight: 700; font-size: 12px;">ĐẠI DIỆN BỘ PHẬN NHẬN</div>
              <div style="font-size: 11px; color: #64748b; font-style: italic;">(Ký, ghi rõ họ tên)</div>
              <div style="height: 45px;"></div>
              <div style="font-weight: 600; font-size: 12px;">\${dep.manager || 'Người nhận'}</div>
            </div>
            <div>
              <div style="font-weight: 700; font-size: 12px;">TRƯỞNG KHO DUYỆT</div>
              <div style="font-size: 11px; color: #64748b; font-style: italic;">(Ký và xác nhận xuất kho)</div>
              <div style="height: 45px;"></div>
              <div style="font-weight: 600; font-size: 12px;">\${ord.approver || 'Trưởng kho'}</div>
            </div>
          </div>
        </div>
      \`;
    }

    function printIssue() {
      const st = CanifaStore.getState();
      const ord = (st.internalExports || []).find(x => x.code === currentDetailExportCode);
      if (!ord) {
        CanifaUI.showToast('Chưa chọn phiếu xuất để in!', true);
        return;
      }
      const html = buildIssuePrintHtml(ord);
      CanifaPrint.print(html);
    }

    function downloadIssuePDF() {
      const st = CanifaStore.getState();
      const ord = (st.internalExports || []).find(x => x.code === currentDetailExportCode);
      if (!ord) {
        CanifaUI.showToast('Chưa chọn phiếu xuất để tải PDF!', true);
        return;
      }
      const html = buildIssuePrintHtml(ord);
      CanifaPrint.downloadPDF(html, \`\${ord.code}.pdf\`);
    }

    function _old_printIssue_unused() {
      const st = CanifaStore.getState();
      const ord = (st.internalExports || []).find(x => x.code === currentDetailExportCode);
      if (!ord) return;`;

html = html.replace(oldPrintIssueFn, newPrintIssueFn);

fs.writeFileSync(filePath, html, 'utf8');
console.log('Successfully updated internal_export.html');
