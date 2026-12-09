const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'FE', 'category_list.html');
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

// 3. Update table id
html = html.replace(
  '<table class="data-table">',
  '<table class="data-table" id="tblCategories">'
);

// 4. Add Drawer markup before <script src="shared_store.js">
const drawerMarkup = `  <!-- DRAWER XEM DANH SÁCH SẢN PHẨM THUỘC DANH MỤC (YÊU CẦU 4) -->
  <div class="drawer-backdrop" id="drawerCategoryProducts" onclick="closeCategoryDrawer()">
    <div class="drawer-content" style="width: 540px; max-width: 95vw;" onclick="event.stopPropagation()">
      <div class="drawer-header" style="background: #f8fafc; border-bottom: 1px solid var(--border-light); padding: 16px 20px;">
        <div>
          <strong style="font-size: 16px; color: var(--text-main);" id="txtDrawerCatTitle">Danh mục: Áo polo</strong>
          <div style="font-size: 12.5px; color: var(--text-muted); margin-top: 3px;" id="txtDrawerCatSub">Mã DM: AO | 12 sản phẩm SKU</div>
        </div>
        <i class="fa-solid fa-xmark" style="cursor: pointer; font-size: 18px; color: var(--text-muted);" onclick="closeCategoryDrawer()"></i>
      </div>
      <div class="drawer-body" style="padding: 16px; overflow-y: auto; flex: 1;">
        <div style="margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 13px; font-weight: 600; color: var(--text-label);">Danh sách SKU sản phẩm</span>
          <a href="#" id="btnOpenInProdList" class="btn-primary-main" style="height: 30px; font-size: 12.5px; padding: 0 10px; text-decoration: none;">
            <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 11px;"></i> Mở trong Danh sách SP
          </a>
        </div>
        <div style="border: 1px solid var(--border-light); border-radius: 6px; overflow: hidden;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="background: #f4f6f8; border-bottom: 1px solid var(--border-light); text-align: left;">
                <th style="padding: 8px 10px;">Mã SKU</th>
                <th style="padding: 8px 10px;">Tên sản phẩm</th>
                <th style="padding: 8px 10px;">Kệ</th>
                <th style="padding: 8px 10px; text-align: right;">Tồn</th>
                <th style="padding: 8px 10px; text-align: center;">Trạng thái</th>
              </tr>
            </thead>
            <tbody id="tblDrawerCatProductsBody"></tbody>
          </table>
        </div>
      </div>
      <div class="drawer-footer" style="padding: 12px 20px; border-top: 1px solid var(--border-light); display: flex; justify-content: flex-end;">
        <button class="btn-modal-cancel" onclick="closeCategoryDrawer()">Đóng</button>
      </div>
    </div>
  </div>

  <script src="shared_store.js"></script>`;

html = html.replace('  <script src="shared_store.js"></script>', drawerMarkup);

// 5. Update renderCategoriesTable to make row clickable and open category drawer
const oldHeaderRow = `      document.getElementById('catTableHeaderRow').innerHTML = \`
        <th style="width: 36px; text-align: center;">
          <i class="fa-solid fa-gear" style="color: var(--text-placeholder); cursor: pointer;" onclick="openCatColModal()"></i>
        </th>
        <th style="width: 36px; text-align: center;"><input type="checkbox"></th>
        \${activeCatCols.map(c => \`<th>\${c.label}</th>\`).join('')}
      \`;`;

const newHeaderRow = `      document.getElementById('catTableHeaderRow').innerHTML = \`
        <th style="width: 36px; text-align: center;" class="no-resize">
          <i class="fa-solid fa-gear" style="color: var(--text-placeholder); cursor: pointer;" onclick="openCatColModal()"></i>
        </th>
        <th style="width: 36px; text-align: center;" class="no-resize"><input type="checkbox" onclick="event.stopPropagation()"></th>
        \${activeCatCols.map(c => \`<th data-col="\${c.key}">\${c.label}</th>\`).join('')}
      \`;`;

html = html.replace(oldHeaderRow, newHeaderRow);

const oldRows = `      const tbody = document.getElementById('catTableBody');
      tbody.innerHTML = items.map(c => {
        let tds = \`<td></td><td style="text-align:center;"><input type="checkbox"></td>\`;
        activeCatCols.forEach(col => {
          if (col.key === 'name') {
            tds += \`<td><div class="item-cell"><a href="products_list.html" class="item-thumbnail"><i class="fa-solid \${c.icon || 'fa-shirt'}"></i></a><a href="products_list.html" class="item-name">\${c.name}</a></div></td>\`;
          } else if (col.key === 'code') tds += \`<td>\${c.code}</td>\`;
          else if (col.key === 'type') tds += \`<td>\${c.type}</td>\`;
          else if (col.key === 'qty') tds += \`<td>\${c.qty}</td>\`;
          else if (col.key === 'rule') tds += \`<td style="font-size:12.5px;color:var(--text-muted);">\${(c.rule || '—').replace(/\\n/g, '<br>')}</td>\`;
          else if (col.key === 'createdDate') tds += \`<td>\${c.createdDate || '15/09/2026'}</td>\`;
        });
        return \`<tr>\${tds}</tr>\`;
      }).join('');`;

const newRows = `      const tbody = document.getElementById('catTableBody');
      tbody.innerHTML = items.map(c => {
        let tds = \`<td onclick="event.stopPropagation()"></td><td style="text-align:center;" onclick="event.stopPropagation()"><input type="checkbox"></td>\`;
        activeCatCols.forEach(col => {
          if (col.key === 'name') {
            tds += \`<td><div class="item-cell"><div class=\"item-thumbnail\"><i class=\"fa-solid \${c.icon || 'fa-shirt'}\"></i></div><span class=\"item-name\" style=\"font-weight:600;\">\${c.name}</span></div></td>\`;
          } else if (col.key === 'code') tds += \`<td><strong>\${c.code || '—'}</strong></td>\`;
          else if (col.key === 'type') tds += \`<td><span class=\"badge-pill\" style=\"background:\${c.type === 'Tự động' ? '#e8f4ff' : '#f1f3f5'};color:\${c.type === 'Tự động' ? '#0066cc' : '#495057'};padding:2px 8px;border-radius:12px;font-size:12px;\">\${c.type}</span></td>\`;
          else if (col.key === 'qty') tds += \`<td style=\"font-weight:600;\">\${c.qty || 0}</td>\`;
          else if (col.key === 'rule') tds += \`<td style="font-size:12.5px;color:var(--text-muted);">\${(c.rule || '—').replace(/\\n/g, '<br>')}</td>\`;
          else if (col.key === 'createdDate') tds += \`<td>\${c.createdDate || '15/09/2026'}</td>\`;
        });
        return \`<tr class=\"clickable-row\" onclick=\"openCategoryDrawer('\${c.code || ''}', '\${encodeURIComponent(c.name)}')\" style=\"cursor:pointer;\">\${tds}</tr>\`;
      }).join('');

      CanifaUI.initResizableTable('#tblCategories');
      CanifaUI.initSortableTable('#tblCategories');`;

html = html.replace(oldRows, newRows);

// 6. Add openCategoryDrawer and closeCategoryDrawer functions to script
const scriptExtension = `
    let currentSelectedCatCode = '';
    function openCategoryDrawer(code, encodedName) {
      const catName = decodeURIComponent(encodedName || '');
      const st = CanifaStore.getState();
      const cat = st.categories.find(c => c.code === code || c.name === catName) || { code, name: catName, qty: 0 };
      
      document.getElementById('txtDrawerCatTitle').innerText = \`Danh mục: \${cat.name}\`;
      document.getElementById('txtDrawerCatSub').innerText = \`Mã danh mục: \${cat.code || '—'} | Loại: \${cat.type || 'Thủ công'}\`;
      document.getElementById('btnOpenInProdList').href = \`products_list.html?catCode=\${encodeURIComponent(cat.code || '')}&catName=\${encodeURIComponent(cat.name)}\`;

      // Lọc các SKU thuộc danh mục này
      const prods = (st.products || []).filter(p => {
        if (p.category === cat.name) return true;
        if (cat.code && p.sku && p.sku.startsWith(cat.code + '-')) return true;
        if (cat.name === 'Áo khoác' && (p.name.includes('Áo khoác') || p.name.includes('Áo Nỉ') || p.name.includes('Áo Phao'))) return true;
        if (cat.name === 'Áo polo' && (p.name.includes('Polo') || p.name.includes('Áo Polo'))) return true;
        return false;
      });

      const bodyEl = document.getElementById('tblDrawerCatProductsBody');
      if (prods.length === 0) {
        bodyEl.innerHTML = '<tr><td colspan="5" style="padding: 24px; text-align: center; color: var(--text-muted);">Chưa có sản phẩm SKU nào thuộc danh mục này</td></tr>';
      } else {
        bodyEl.innerHTML = prods.map(p => {
          const isAct = p.status !== 'inactive';
          return \`
            <tr style="border-bottom: 1px solid var(--border-light); cursor: pointer;" onclick="window.location.href='product_detail.html?id=\${p.id}&sku=\${encodeURIComponent(p.sku)}'">
              <td style="padding: 8px 10px;"><strong>\${p.sku}</strong></td>
              <td style="padding: 8px 10px; color: var(--primary);">\${p.name}</td>
              <td style="padding: 8px 10px;">\${p.location || p.primaryLocation || 'A01'}</td>
              <td style="padding: 8px 10px; text-align: right; font-weight: 600;">\${(p.available || p.stock || 0).toLocaleString()}</td>
              <td style="padding: 8px 10px; text-align: center;">
                <span style="font-size: 11px; padding: 2px 6px; border-radius: 10px; background: \${isAct ? '#e6fcf5' : '#f1f3f5'}; color: \${isAct ? '#0ca678' : '#868e96'}; font-weight: 600;">
                  \${isAct ? 'Sử dụng' : 'Không dùng'}
                </span>
              </td>
            </tr>
          \`;
        }).join('');
      }

      document.getElementById('drawerCategoryProducts').style.display = 'flex';
    }

    function closeCategoryDrawer() {
      document.getElementById('drawerCategoryProducts').style.display = 'none';
    }
`;

html = html.replace('  </script>', scriptExtension + '\n  </script>');

fs.writeFileSync(filePath, html, 'utf8');
console.log('Successfully updated category_list.html');
