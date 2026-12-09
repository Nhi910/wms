const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'FE', 'products_list.html');
let html = fs.readFileSync(filePath, 'utf8');

// 1. Update tabs to V4 status tabs
html = html.replace(
  `<div class="tab-item active" id="tabProdAll" onclick="setProdTab('all')">Tất cả</div>
          <div class="tab-item" id="tabProdAvailable" onclick="setProdTab('available')">Đang có tồn</div>
          <div class="tab-item" id="tabProdOut" onclick="setProdTab('out')">Hết hàng</div>`,
  `<div class="tab-item active" id="tabProdAll" onclick="setProdTab('all')">Tất cả</div>
          <div class="tab-item" id="tabProdActive" onclick="setProdTab('active')">Sử dụng</div>
          <div class="tab-item" id="tabProdInactive" onclick="setProdTab('inactive')">Không sử dụng</div>`
);

// 2. Update filter-bar class to include filter-bar-nowrap
html = html.replace(
  '<div class="filter-bar">',
  '<div class="filter-bar filter-bar-nowrap">'
);

// 3. Ensure card-table-wrapper has proper height
html = html.replace(
  '<div class="card-table-wrapper">',
  '<div class="card-table-wrapper" style="height: calc(100vh - 185px); display: flex; flex-direction: column; overflow: hidden;">'
);

// 4. Update table id
html = html.replace(
  '<table class="data-table">',
  '<table class="data-table" id="tblProducts">'
);

// 5. Update script logic: ALL_PROD_COLS and status handling and URL params
const oldColsSnippet = `    const ALL_PROD_COLS = [
      { key: 'name', label: 'Sản phẩm', default: true, disabled: true },
      { key: 'sku', label: 'Mã SKU', default: true },
      { key: 'stock', label: 'Có thể bán / Tồn', default: true },
      { key: 'groupType', label: 'Loại sản phẩm', default: true },
      { key: 'category', label: 'Danh mục', default: true },
      { key: 'brand', label: 'Nhãn hiệu', default: true },
      { key: 'costPrice', label: 'Giá vốn', default: false },
      { key: 'sellPrice', label: 'Giá bán', default: false },
      { key: 'createdDate', label: 'Ngày khởi tạo', default: true }
    ];`;

const newColsSnippet = `    const ALL_PROD_COLS = [
      { key: 'name', label: 'Sản phẩm', default: true, disabled: true },
      { key: 'sku', label: 'Mã SKU', default: true },
      { key: 'status', label: 'Trạng thái', default: true },
      { key: 'stock', label: 'Tồn khả dụng', default: true },
      { key: 'primaryLocation', label: 'Kệ chính', default: true },
      { key: 'category', label: 'Danh mục', default: true },
      { key: 'brand', label: 'Nhãn hiệu', default: true },
      { key: 'costPrice', label: 'Giá vốn', default: false },
      { key: 'createdDate', label: 'Ngày khởi tạo', default: true }
    ];`;

html = html.replace(oldColsSnippet, newColsSnippet);

// Update DOMContentLoaded to read URL param
const oldDomLoaded = `    window.addEventListener('DOMContentLoaded', () => {
      CanifaUI.initStandardLayout('products', 'products_list');
      const st = CanifaStore.getState();
      document.getElementById('prodFilterCatList').innerHTML = st.categories.slice(0, 15).map(c => \`
        <label class="checkbox-label"><input type="checkbox" name="f_prod_cat" value="\${c.name}"> <span>\${c.name}</span></label>
      \`).join('');
      renderProductsTable();`;

const newDomLoaded = `    window.addEventListener('DOMContentLoaded', () => {
      CanifaUI.initStandardLayout('products', 'products_list');
      const st = CanifaStore.getState();
      document.getElementById('prodFilterCatList').innerHTML = st.categories.slice(0, 15).map(c => \`
        <label class="checkbox-label"><input type="checkbox" name="f_prod_cat" value="\${c.name}"> <span>\${c.name}</span></label>
      \`).join('');

      // Đọc URL param catCode / catName
      const urlParams = new URLSearchParams(window.location.search);
      const catParam = urlParams.get('catName') || urlParams.get('catCode') || urlParams.get('cat');
      if (catParam) {
        const found = st.categories.find(c => c.code === catParam || c.name.toLowerCase() === catParam.toLowerCase() || (c.code && c.code.toLowerCase() === catParam.toLowerCase()));
        const targetName = found ? found.name : catParam;
        prodFilters.categories = [targetName];
      }

      renderProductsTable();`;

html = html.replace(oldDomLoaded, newDomLoaded);

// Update setProdTab
const oldSetProdTab = `    function setProdTab(tab) {
      prodTab = tab;
      ['tabProdAll', 'tabProdAvailable', 'tabProdOut'].forEach(id => document.getElementById(id).classList.remove('active'));
      if (tab === 'all') document.getElementById('tabProdAll').classList.add('active');
      if (tab === 'available') document.getElementById('tabProdAvailable').classList.add('active');
      if (tab === 'out') document.getElementById('tabProdOut').classList.add('active');
      prodPage = 1;
      renderProductsTable();
    }`;

const newSetProdTab = `    function setProdTab(tab) {
      prodTab = tab;
      ['tabProdAll', 'tabProdActive', 'tabProdInactive'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('active');
      });
      if (tab === 'all' && document.getElementById('tabProdAll')) document.getElementById('tabProdAll').classList.add('active');
      if (tab === 'active' && document.getElementById('tabProdActive')) document.getElementById('tabProdActive').classList.add('active');
      if (tab === 'inactive' && document.getElementById('tabProdInactive')) document.getElementById('tabProdInactive').classList.add('active');
      prodPage = 1;
      renderProductsTable();
    }`;

html = html.replace(oldSetProdTab, newSetProdTab);

// Update getFilteredProducts to filter by active / inactive
const oldGetFiltered = `      return st.products.filter(p => {
        if (prodTab === 'available' && p.stock <= 0) return false;
        if (prodTab === 'out' && p.stock > 0) return false;`;

const newGetFiltered = `      return st.products.filter(p => {
        const pStatus = p.status || 'active';
        if (prodTab === 'active' && pStatus === 'inactive') return false;
        if (prodTab === 'inactive' && pStatus !== 'inactive') return false;`;

html = html.replace(oldGetFiltered, newGetFiltered);

// Update chips in renderProductsTable
const oldChips = `      if (prodTab === 'available') chips.push({ text: 'Trạng thái: Đang có tồn', clear: () => setProdTab('all') });
      if (prodTab === 'out') chips.push({ text: 'Trạng thái: Hết hàng', clear: () => setProdTab('all') });`;

const newChips = `      if (prodTab === 'active') chips.push({ text: 'Trạng thái: Sử dụng', clear: () => setProdTab('all') });
      if (prodTab === 'inactive') chips.push({ text: 'Trạng thái: Không sử dụng', clear: () => setProdTab('all') });`;

html = html.replace(oldChips, newChips);

// Update header row to have data-col
const oldHeaderRow = `      document.getElementById('prodTableHeaderRow').innerHTML = \`
        <th style="width: 36px; text-align: center;">
          <i class="fa-solid fa-gear" style="color: var(--text-placeholder); cursor: pointer;" onclick="openProdColModal()"></i>
        </th>
        <th style="width: 36px; text-align: center;"><input type="checkbox"></th>
        \${activeProdCols.map(c => \`<th>\${c.label}</th>\`).join('')}
      \`;`;

const newHeaderRow = `      document.getElementById('prodTableHeaderRow').innerHTML = \`
        <th style="width: 36px; text-align: center;" class="no-resize">
          <i class="fa-solid fa-gear" style="color: var(--text-placeholder); cursor: pointer;" onclick="openProdColModal()"></i>
        </th>
        <th style="width: 36px; text-align: center;" class="no-resize"><input type="checkbox" onclick="event.stopPropagation()"></th>
        \${activeProdCols.map(c => \`<th data-col="\${c.key}">\${c.label}</th>\`).join('')}
      \`;`;

html = html.replace(oldHeaderRow, newHeaderRow);

// Update rows to make row clickable and render status & primaryLocation
const oldRowsMap = `        tbody.innerHTML = items.map(p => {
          let tds = \`<td></td><td style="text-align:center;"><input type="checkbox"></td>\`;
          activeProdCols.forEach(c => {
            if (c.key === 'name') {
              tds += \`<td><div class="product-cell"><a href="product_detail.html?id=\${p.id}" class="product-thumb"><i class="fa-solid fa-shirt"></i></a><div><a href="product_detail.html?id=\${p.id}" class="product-name">\${p.name}</a><div style="font-size:12px;color:var(--text-muted);">\${p.variant || ''}</div></div></div></td>\`;
            } else if (c.key === 'sku') tds += \`<td>\${p.sku}</td>\`;
            else if (c.key === 'stock') tds += \`<td style="font-weight:600;color:\${p.stock === 0 ? 'var(--danger)' : 'var(--text-main)'};">\${p.stock.toLocaleString()} \${p.unit}</td>\`;
            else if (c.key === 'groupType') tds += \`<td>\${p.groupType}</td>\`;
            else if (c.key === 'category') tds += \`<td>\${p.category || '—'}</td>\`;
            else if (c.key === 'brand') tds += \`<td>\${p.brand || 'Canifa'}</td>\`;
            else if (c.key === 'costPrice') tds += \`<td>\${Number(p.costPrice).toLocaleString()}₫</td>\`;
            else if (c.key === 'sellPrice') tds += \`<td>\${Number(p.sellPrice).toLocaleString()}₫</td>\`;
            else if (c.key === 'createdDate') tds += \`<td>\${p.createdDate}</td>\`;
          });
          return \`<tr>\${tds}</tr>\`;
        }).join('');`;

const newRowsMap = `        tbody.innerHTML = items.map(p => {
          let tds = \`<td onclick="event.stopPropagation()"></td><td style="text-align:center;" onclick="event.stopPropagation()"><input type="checkbox"></td>\`;
          activeProdCols.forEach(c => {
            if (c.key === 'name') {
              tds += \`<td><div class="product-cell"><div class="product-thumb"><i class="fa-solid fa-shirt"></i></div><div><span class="product-name">\${p.name}</span><div style="font-size:12px;color:var(--text-muted);">\${p.variant || ''}</div></div></div></td>\`;
            } else if (c.key === 'sku') tds += \`<td><strong>\${p.sku}</strong></td>\`;
            else if (c.key === 'status') {
              const isAct = p.status !== 'inactive';
              tds += \`<td><span class="badge-pill" style="background:\${isAct ? '#e6fcf5' : '#f1f3f5'};color:\${isAct ? '#0ca678' : '#868e96'};padding:3px 8px;border-radius:12px;font-size:12px;font-weight:600;">\${isAct ? 'Sử dụng' : 'Không sử dụng'}</span></td>\`;
            }
            else if (c.key === 'stock') tds += \`<td style="font-weight:600;color:\${(p.available || p.stock) === 0 ? 'var(--danger)' : 'var(--text-main)'};">\${(p.available || p.stock || 0).toLocaleString()} \${p.unit || 'Cái'}</td>\`;
            else if (c.key === 'primaryLocation') tds += \`<td>\${p.location || p.primaryLocation || 'A01'}</td>\`;
            else if (c.key === 'category') tds += \`<td>\${p.category || '—'}</td>\`;
            else if (c.key === 'brand') tds += \`<td>\${p.brand || 'Canifa'}</td>\`;
            else if (c.key === 'costPrice') tds += \`<td>\${Number(p.costPrice || 0).toLocaleString()}₫</td>\`;
            else if (c.key === 'createdDate') tds += \`<td>\${p.createdDate || '15/10/2026'}</td>\`;
          });
          return \`<tr class=\"clickable-row\" onclick=\"window.location.href='product_detail.html?id=\${p.id}&sku=\${encodeURIComponent(p.sku)}'\" style=\"cursor:pointer;\">\${tds}</tr>\`;
        }).join('');

        CanifaUI.initResizableTable('#tblProducts');
        CanifaUI.initSortableTable('#tblProducts');`;

html = html.replace(oldRowsMap, newRowsMap);

fs.writeFileSync(filePath, html, 'utf8');
console.log('Successfully updated products_list.html');
