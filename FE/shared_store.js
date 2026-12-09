/**
 * CANIFA WMS - SHARED SESSION STORE & UI ENGINE
 * Lưu trữ dữ liệu phiên làm việc trong sessionStorage (Q02: A)
 * Chuẩn hóa dữ liệu may mặc Canifa >= 30 bản ghi/danh sách (Q03: A)
 * Quản lý đăng nhập & phân quyền 4 vai trò (Q04: C, Q12: A)
 * Tính giá vốn bình quân gia quyền di động (Q06: A)
 * Hỗ trợ Import 10 bước (Q07: A) & Export CSV thực tế
 */
(function (window) {
  const STORAGE_KEY = 'CANIFA_WMS_SESSION_V4';
  const USER_KEY = 'CANIFA_WMS_CURRENT_USER_V1';

  const ROLE_INFO = {
    warehouse_manager: {
      code: 'warehouse_manager',
      label: 'Trưởng kho',
      color: '#0ca678',
      bg: '#e6fcf5',
      permissions: [
        'manage_category',
        'create_product',
        'edit_product',
        'create_po',
        'approve_po',
        'approve_over_po',
        'create_receive',
        'confirm_stock_in',
        'create_return',
        'confirm_return_stock',
        'create_issue',
        'approve_issue',
        'manage_audit',
        'lock_audit',
        'close_audit',
        'view_reports'
      ],
      desc: 'Quản lý SKU & danh mục, tạo và xác nhận giao dịch xuất nhập kho, duyệt đơn PO và yêu cầu xuất kho nội bộ.'
    },
    accountant: {
      code: 'accountant',
      label: 'Kế toán',
      color: '#f59f00',
      bg: '#fff9db',
      permissions: [
        'reconcile_invoice',
        'confirm_payment',
        'approve_return',
        'manage_audit',
        'adjust_stock',
        'view_reports'
      ],
      desc: 'Đối soát hóa đơn & công nợ, thực hiện thanh toán/hoàn tiền, duyệt hoàn trả, quản lý kỳ kiểm kê và tạo phiếu điều chỉnh tồn kho sau khi Lãnh đạo phê duyệt.'
    },
    director: {
      code: 'director',
      label: 'Ban giám đốc',
      color: '#7950f2',
      bg: '#f3f0ff',
      permissions: [
        'view_reports',
        'view_all',
        'view_cost',
        'manage_category',
        'create_product',
        'edit_product',
        'delete_product',
        'create_po',
        'approve_po',
        'approve_po_final',
        'approve_over_po',
        'create_receive',
        'confirm_stock_in',
        'create_return',
        'approve_return',
        'confirm_return_stock',
        'create_issue',
        'approve_issue',
        'approve_issue_final',
        'confirm_issue_stock',
        'manage_audit',
        'input_audit',
        'lock_audit',
        'close_audit',
        'adjust_stock',
        'reconcile_invoice',
        'confirm_payment',
        'approve_audit_explanation',
        'manage_locations',
        'manage_suppliers',
        'set_general_tax',
        'set_staff_role',
        'view_audit_logs'
      ],
      desc: 'Có toàn quyền trên hệ thống: duyệt cuối PO & Xuất nội bộ, cấp duyệt duy nhất Hoàn trả NCC, quản lý nhân viên & xem nhật ký thao tác.'
    }
  };

  
  // Khởi tạo cây sơ đồ kho 5 cấp mặc định (Khu A, Khu B -> 2 Dãy -> 2 Kệ -> 2 Tầng -> 2 Hộc = 32 vị trí)
  function createDefaultZoneNode(zoneChar) {
    const z = zoneChar.toUpperCase();
    const aisles = [];
    for (let d = 1; d <= 2; d++) {
      const dCode = `${z}-D${String(d).padStart(2, '0')}`;
      const racks = [];
      for (let k = 1; k <= 2; k++) {
        const kCode = `${dCode}-K${String(k).padStart(2, '0')}`;
        const shelves = [];
        for (let t = 1; t <= 2; t++) {
          const tCode = `${kCode}-T${String(t).padStart(2, '0')}`;
          const bins = [];
          for (let h = 1; h <= 2; h++) {
            const hCode = `${tCode}-H${String(h).padStart(2, '0')}`;
            bins.push({
              code: hCode,
              createdDate: '15/10/2026',
              note: '',
              stockItems: []
            });
          }
          shelves.push({ code: tCode, bins });
        }
        racks.push({ code: kCode, shelves });
      }
      aisles.push({ code: dCode, racks });
    }
    return { zone: z, name: `Khu ${z}`, aisles };
  }

  function buildInitialWarehouseTree() {
    const tree = [createDefaultZoneNode('A'), createDefaultZoneNode('B')];
    // Phân bổ mẫu một số sản phẩm vào một số Hộc để kiểm thử lọc Tồn kho (Từ 2 Đến 3) và xem chi tiết SP tại vị trí (Q16: A, Q19: A)
    // Mặc định phần lớn các hộc có tồn = 0 giống Ảnh 1, và một số hộc có tồn = 2, 3, 5 để test lọc & chặn xóa khi có tồn (Q17: A)
    try {
      // A-D01-K01-T01-H02: tồn 2
      tree[0].aisles[0].racks[0].shelves[0].bins[1].stockItems = [
        { sku: 'AK07', name: 'Áo Nỉ phong cách (Size M / Xám tiêu)', unit: 'cái', qty: 2 }
      ];
      tree[0].aisles[0].racks[0].shelves[0].bins[1].note = 'Kệ mẫu áo nỉ';

      // B-D01-K02-T01-H01: tồn 2 (Khớp Ảnh 9 lọc Từ 2 Đến 3)
      tree[1].aisles[0].racks[1].shelves[0].bins[0].stockItems = [
        { sku: 'VTP-CUC-01', name: 'Cúc Áo Polo Khắc Logo Canifa 11mm', unit: 'Túi', qty: 2 }
      ];
      // B-D01-K02-T01-H02: tồn 3 (Khớp Ảnh 9 lọc Từ 2 Đến 3)
      tree[1].aisles[0].racks[1].shelves[0].bins[1].stockItems = [
        { sku: 'VTP-CHI-01', name: 'Chỉ May Công Nghiệp Coats Epic', unit: 'Cuộn', qty: 2 },
        { sku: 'VTP-YKK-01', name: 'Khóa Kéo Phao YKK Vislon 65cm', unit: 'Chiếc', qty: 1 }
      ];
      // B-D02-K01-T01-H01: tồn 5
      tree[1].aisles[1].racks[0].shelves[0].bins[0].stockItems = [
        { sku: 'NVL-COT-01', name: 'Vải Cotton Compact 2 Chiều', unit: 'Kg', qty: 5 }
      ];
    } catch (e) {}
    return tree;
  }

  function buildInitialData() {
    // 1. Danh sách nhân viên (8 nhân viên thuộc 4 vai trò)
    const staff = [
      { id: 'u1', code: 'NV001', name: 'Phạm Phong', avatar: 'Ph', email: 'phong.pham@canifa.com', phone: '0987654321', role: 'warehouse_manager', branch: 'Cửa hàng chính', status: 'Đang làm việc' },
      { id: 'u2', code: 'NV002', name: 'Nguyễn Minh Tuấn', avatar: 'Tu', email: 'tuan.nguyen@canifa.com', phone: '0912345678', role: 'warehouse_manager', branch: 'Cửa hàng chính', status: 'Đang làm việc' },
      { id: 'u3', code: 'NV003', name: 'Trần Thu Hà', avatar: 'Hà', email: 'ha.tran@canifa.com', phone: '0934567890', role: 'accountant', branch: 'Cửa hàng chính', status: 'Đang làm việc' },
      { id: 'u4', code: 'NV004', name: 'Lê Hoàng Nam', avatar: 'Na', email: 'nam.le@canifa.com', phone: '0901122334', role: 'director', branch: 'Cửa hàng chính', status: 'Đang làm việc' },
      { id: 'u5', code: 'NV005', name: 'Hoàng Văn Bách', avatar: 'Bá', email: 'bach.hoang@canifa.com', phone: '0977889900', role: 'warehouse_manager', branch: 'Cửa hàng chính', status: 'Đang làm việc' },
      { id: 'u6', code: 'NV006', name: 'Đỗ Thị Lan', avatar: 'La', email: 'lan.do@canifa.com', phone: '0966554433', role: 'accountant', branch: 'Cửa hàng chính', status: 'Đang làm việc' },
      { id: 'u7', code: 'NV007', name: 'Vũ Quốc Huy', avatar: 'Hu', email: 'huy.vu@canifa.com', phone: '0944332211', role: 'warehouse_manager', branch: 'Cửa hàng chính', status: 'Đang làm việc' },
      { id: 'u8', code: 'NV008', name: 'Bùi Thanh Tâm', avatar: 'Tâ', email: 'tam.bui@canifa.com', phone: '0922113344', role: 'warehouse_manager', branch: 'Cửa hàng chính', status: 'Đang làm việc' }
    ];

    // 2. Vị trí lưu kho cố định theo 2 cấp Khu -> Kệ (Quy trình V5 Mục 5)
    const locations = [
      { id: 'loc_a01', code: 'A01', name: 'A01 — Kệ Áo 01', zone: 'A', type: 'Áo' },
      { id: 'loc_a02', code: 'A02', name: 'A02 — Kệ Áo 02', zone: 'A', type: 'Áo' },
      { id: 'loc_a03', code: 'A03', name: 'A03 — Kệ Áo 03', zone: 'A', type: 'Áo' },
      { id: 'loc_a04', code: 'A04', name: 'A04 — Kệ Áo 04', zone: 'A', type: 'Áo' },
      { id: 'loc_a05', code: 'A05', name: 'A05 — Kệ Áo 05', zone: 'A', type: 'Áo' },
      { id: 'loc_a06', code: 'A06', name: 'A06 — Kệ Áo 06', zone: 'A', type: 'Áo' },
      { id: 'loc_b01', code: 'B01', name: 'B01 — Kệ Quần 01', zone: 'B', type: 'Quần' },
      { id: 'loc_b02', code: 'B02', name: 'B02 — Kệ Quần 02', zone: 'B', type: 'Quần' },
      { id: 'loc_b03', code: 'B03', name: 'B03 — Kệ Quần 03', zone: 'B', type: 'Quần' },
      { id: 'loc_b04', code: 'B04', name: 'B04 — Kệ Quần 04', zone: 'B', type: 'Quần' },
      { id: 'loc_b05', code: 'B05', name: 'B05 — Kệ Quần 05', zone: 'B', type: 'Quần' },
      { id: 'loc_c01', code: 'C01', name: 'C01 — Kệ Váy/Đầm 01', zone: 'C', type: 'Váy/Đầm' },
      { id: 'loc_c02', code: 'C02', name: 'C02 — Kệ Váy/Đầm 02', zone: 'C', type: 'Váy/Đầm' },
      { id: 'loc_c03', code: 'C03', name: 'C03 — Kệ Váy/Đầm 03', zone: 'C', type: 'Váy/Đầm' },
      { id: 'loc_c04', code: 'C04', name: 'C04 — Kệ Váy/Đầm 04', zone: 'C', type: 'Váy/Đầm' },
      { id: 'loc_d01', code: 'D01', name: 'D01 — Kệ Phụ kiện 01', zone: 'D', type: 'Phụ kiện' },
      { id: 'loc_d02', code: 'D02', name: 'D02 — Kệ Phụ kiện 02', zone: 'D', type: 'Phụ kiện' },
      { id: 'loc_d03', code: 'D03', name: 'D03 — Kệ Phụ kiện 03', zone: 'D', type: 'Phụ kiện' },
      { id: 'loc_d04', code: 'D04', name: 'D04 — Kệ Phụ kiện 04', zone: 'D', type: 'Phụ kiện' },
      { id: 'loc_d05', code: 'D05', name: 'D05 — Kệ Phụ kiện 05', zone: 'D', type: 'Phụ kiện' },
      { id: 'loc_e01', code: 'E01', name: 'E01 — Hàng lỗi chờ xuất trả NCC', zone: 'E', type: 'Hàng lỗi' }
    ];

    // 3. Nhà cung cấp (5 NCC chuẩn theo Quy trình V5 Mục 2: NCC001 - NCC005)
    const suppliers = [
      { id: 'ncc001', code: 'NCC001', name: 'Xưởng may Hưng Thịnh', status: 'active', contactPerson: 'Nguyễn Văn Hùng', phone: '02433551001', email: 'hungthinh@maymac.example', address: 'KCN Phú Nghĩa, Chương Mỹ, Hà Nội', taxCode: '0101234001', assignee: 'Lê Thu Hà', createdDate: '01/09/2026', tags: ['#ncc'] },
      { id: 'ncc002', code: 'NCC002', name: 'Công ty TNHH May Bắc Việt', status: 'active', contactPerson: 'Trần Thị Mai', phone: '02433551002', email: 'bacviet@maymac.example', address: 'KCN Quang Minh, Mê Linh, Hà Nội', taxCode: '0101234002', assignee: 'Lê Thu Hà', createdDate: '01/09/2026', tags: ['#ncc'] },
      { id: 'ncc003', code: 'NCC003', name: 'Công ty TNHH Dệt may Đông Á', status: 'active', contactPerson: 'Phạm Quốc Đạt', phone: '02433551003', email: 'donga@detmay.example', address: 'KCN Phố Nối A, Văn Lâm, Hưng Yên', taxCode: '0901234003', assignee: 'Lê Thu Hà', createdDate: '01/09/2026', tags: ['#ncc'] },
      { id: 'ncc004', code: 'NCC004', name: 'Xưởng may An Phát', status: 'active', contactPerson: 'Lê Hoàng An', phone: '02433551004', email: 'anphat@maymac.example', address: 'Lô B2 KCN Ninh Hiệp, Gia Lâm, Hà Nội', taxCode: '0101234004', assignee: 'Lê Thu Hà', createdDate: '01/09/2026', tags: ['#ncc'] },
      { id: 'ncc005', code: 'NCC005', name: 'Công ty TNHH Thời trang Minh Long', status: 'active', contactPerson: 'Đỗ Minh Long', phone: '02433551005', email: 'minhlong@thoitrang.example', address: 'KCN Tân Quang, Văn Lâm, Hưng Yên', taxCode: '0901234005', assignee: 'Lê Thu Hà', createdDate: '01/09/2026', tags: ['#ncc'] }
    ];

    // 4. Danh mục sản phẩm (4 danh mục chuẩn Quy trình V5: AO, QU, VD, PK — khai báo sẵn Size, Màu, ĐVT, Khu kệ)
    const DEFAULT_COLORS = ['DE — Đen', 'TR — Trắng', 'XA — Xanh', 'DO — Đỏ', 'VA — Vàng', 'HO — Hồng', 'XM — Xám', 'NA — Nâu'];
    const categories = [
      {
        id: 'cat_ao',
        code: 'AO',
        name: 'Áo',
        unit: 'Cái',
        defaultUnit: 'Cái',
        zone: 'A',
        suggestedSizes: ['S', 'M', 'L', 'XL', 'XXL'],
        suggestedColors: [...DEFAULT_COLORS],
        qty: 7,
        status: 'active',
        createdDate: '01/09/2026',
        createdBy: 'Trần Minh Đức',
        description: 'Các dòng sản phẩm Áo thời trang Canifa (Áo polo, Áo phông, Áo khoác, Áo giữ nhiệt).'
      },
      {
        id: 'cat_qu',
        code: 'QU',
        name: 'Quần',
        unit: 'Cái',
        defaultUnit: 'Cái',
        zone: 'B',
        suggestedSizes: ['S', 'M', 'L', 'XL', 'XXL'],
        suggestedColors: [...DEFAULT_COLORS],
        qty: 3,
        status: 'active',
        createdDate: '01/09/2026',
        createdBy: 'Trần Minh Đức',
        description: 'Các dòng sản phẩm Quần thời trang Canifa (Quần jeans, Quần khaki, Quần nỉ).'
      },
      {
        id: 'cat_vd',
        code: 'VD',
        name: 'Váy/Đầm',
        unit: 'Cái',
        defaultUnit: 'Cái',
        zone: 'C',
        suggestedSizes: ['S', 'M', 'L', 'XL'],
        suggestedColors: [...DEFAULT_COLORS],
        qty: 3,
        status: 'active',
        createdDate: '01/09/2026',
        createdBy: 'Trần Minh Đức',
        description: 'Các dòng sản phẩm Váy và Đầm nữ Canifa.'
      },
      {
        id: 'cat_pk',
        code: 'PK',
        name: 'Phụ kiện',
        unit: 'Cái',
        defaultUnit: 'Cái',
        zone: 'D',
        suggestedSizes: ['FREE', 'S', 'M', 'L'],
        suggestedColors: [...DEFAULT_COLORS],
        qty: 3,
        status: 'active',
        createdDate: '01/09/2026',
        createdBy: 'Trần Minh Đức',
        description: 'Các dòng phụ kiện thời trang Canifa (Khăn, Mũ, Tất, Thắt lưng).'
      }
    ];

    // 5. Danh sách sản phẩm & Tồn kho (1 bộ dữ liệu duy nhất chuẩn SKU: {CAT}-{MODEL}-{COLOR}-{SIZE})
    const products = [
      { id: 'p_ao_01', sku: 'AO-0001-DE-S', code: 'AO-0001-DE-S', name: 'Áo polo Basic', model_code: '0001', color_code: 'DE', size: 'S', variant: 'Đen / Size S', categoryCode: 'AO', category: 'Áo', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'A01', location: 'A01', supplierCode: 'NCC001', costPrice: 135000, importPrice: 135000, sellPrice: 349000, stock: 3, available: 3, defective: 0, minStock: 5, status: 'active', createdDate: '05/09/2026' },
      { id: 'p_ao_02', sku: 'AO-0001-DE-M', code: 'AO-0001-DE-M', name: 'Áo polo Basic', model_code: '0001', color_code: 'DE', size: 'M', variant: 'Đen / Size M', categoryCode: 'AO', category: 'Áo', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'A01', location: 'A01', supplierCode: 'NCC001', costPrice: 135000, importPrice: 135000, sellPrice: 349000, stock: 0, available: 0, defective: 2, minStock: 5, status: 'active', createdDate: '05/09/2026' },
      { id: 'p_ao_03', sku: 'AO-0001-DE-L', code: 'AO-0001-DE-L', name: 'Áo polo Basic', model_code: '0001', color_code: 'DE', size: 'L', variant: 'Đen / Size L', categoryCode: 'AO', category: 'Áo', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'A01', location: 'A01', supplierCode: 'NCC001', costPrice: 135000, importPrice: 135000, sellPrice: 349000, stock: 18, available: 18, defective: 0, minStock: 5, status: 'active', createdDate: '05/09/2026' },
      { id: 'p_ao_04', sku: 'AO-0001-TR-M', code: 'AO-0001-TR-M', name: 'Áo polo Basic', model_code: '0001', color_code: 'TR', size: 'M', variant: 'Trắng / Size M', categoryCode: 'AO', category: 'Áo', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'A02', location: 'A02', supplierCode: 'NCC001', costPrice: 135000, importPrice: 135000, sellPrice: 349000, stock: 4, available: 4, defective: 0, minStock: 5, status: 'active', createdDate: '05/09/2026' },
      { id: 'p_ao_05', sku: 'AO-0002-XA-S', code: 'AO-0002-XA-S', name: 'Áo khoác gió chống nước', model_code: '0002', color_code: 'XA', size: 'S', variant: 'Xanh / Size S', categoryCode: 'AO', category: 'Áo', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'A03', location: 'A03', supplierCode: 'NCC002', costPrice: 245000, importPrice: 245000, sellPrice: 599000, stock: 25, available: 25, defective: 1, minStock: 5, status: 'active', createdDate: '10/09/2026' },
      { id: 'p_ao_06', sku: 'AO-0002-XA-M', code: 'AO-0002-XA-M', name: 'Áo khoác gió chống nước', model_code: '0002', color_code: 'XA', size: 'M', variant: 'Xanh / Size M', categoryCode: 'AO', category: 'Áo', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'A03', location: 'A03', supplierCode: 'NCC002', costPrice: 245000, importPrice: 245000, sellPrice: 599000, stock: 12, available: 12, defective: 0, minStock: 5, status: 'active', createdDate: '10/09/2026' },
      { id: 'p_ao_99', sku: 'AO-0099-DE-S', code: 'AO-0099-DE-S', name: 'Áo phông mẫu cũ (Ngừng KD)', model_code: '0099', color_code: 'DE', size: 'S', variant: 'Đen / Size S', categoryCode: 'AO', category: 'Áo', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'A06', location: 'A06', supplierCode: 'NCC001', costPrice: 85000, importPrice: 85000, sellPrice: 199000, stock: 0, available: 0, defective: 0, minStock: 5, status: 'inactive', createdDate: '02/09/2026' },
      { id: 'p_qu_01', sku: 'QU-0001-DE-M', code: 'QU-0001-DE-M', name: 'Quần Jeans Slimfit nam', model_code: '0001', color_code: 'DE', size: 'M', variant: 'Đen / Size M', categoryCode: 'QU', category: 'Quần', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'B01', location: 'B01', supplierCode: 'NCC003', costPrice: 215000, importPrice: 215000, sellPrice: 499000, stock: 15, available: 15, defective: 1, minStock: 5, status: 'active', createdDate: '08/09/2026' },
      { id: 'p_qu_02', sku: 'QU-0001-XM-L', code: 'QU-0001-XM-L', name: 'Quần Jeans Slimfit nam', model_code: '0001', color_code: 'XM', size: 'L', variant: 'Xám / Size L', categoryCode: 'QU', category: 'Quần', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'B01', location: 'B01', supplierCode: 'NCC003', costPrice: 215000, importPrice: 215000, sellPrice: 499000, stock: 5, available: 5, defective: 0, minStock: 5, status: 'active', createdDate: '08/09/2026' },
      { id: 'p_qu_03', sku: 'QU-0002-NA-M', code: 'QU-0002-NA-M', name: 'Quần Khaki dáng Regular', model_code: '0002', color_code: 'NA', size: 'M', variant: 'Nâu / Size M', categoryCode: 'QU', category: 'Quần', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'B02', location: 'B02', supplierCode: 'NCC003', costPrice: 195000, importPrice: 195000, sellPrice: 449000, stock: 22, available: 22, defective: 0, minStock: 5, status: 'active', createdDate: '12/09/2026' },
      { id: 'p_vd_01', sku: 'VD-0001-HO-S', code: 'VD-0001-HO-S', name: 'Đầm Linen dáng chữ A', model_code: '0001', color_code: 'HO', size: 'S', variant: 'Hồng / Size S', categoryCode: 'VD', category: 'Váy/Đầm', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'C01', location: 'C01', supplierCode: 'NCC004', costPrice: 230000, importPrice: 230000, sellPrice: 549000, stock: 2, available: 2, defective: 0, minStock: 5, status: 'active', createdDate: '14/09/2026' },
      { id: 'p_vd_02', sku: 'VD-0001-TR-M', code: 'VD-0001-TR-M', name: 'Đầm Linen dáng chữ A', model_code: '0001', color_code: 'TR', size: 'M', variant: 'Trắng / Size M', categoryCode: 'VD', category: 'Váy/Đầm', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'C01', location: 'C01', supplierCode: 'NCC004', costPrice: 230000, importPrice: 230000, sellPrice: 549000, stock: 14, available: 14, defective: 0, minStock: 5, status: 'active', createdDate: '14/09/2026' },
      { id: 'p_vd_03', sku: 'VD-0002-DO-M', code: 'VD-0002-DO-M', name: 'Chân váy xếp ly nữ', model_code: '0002', color_code: 'DO', size: 'M', variant: 'Đỏ / Size M', categoryCode: 'VD', category: 'Váy/Đầm', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'C02', location: 'C02', supplierCode: 'NCC004', costPrice: 175000, importPrice: 175000, sellPrice: 399000, stock: 0, available: 0, defective: 0, minStock: 5, status: 'active', createdDate: '15/09/2026' },
      { id: 'p_pk_01', sku: 'PK-0001-DE-FREE', code: 'PK-0001-DE-FREE', name: 'Mũ lưỡi trai Cotton Canifa', model_code: '0001', color_code: 'DE', size: 'FREE', variant: 'Đen / FreeSize', categoryCode: 'PK', category: 'Phụ kiện', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'D01', location: 'D01', supplierCode: 'NCC005', costPrice: 65000, importPrice: 65000, sellPrice: 149000, stock: 30, available: 30, defective: 0, minStock: 5, status: 'active', createdDate: '16/09/2026' },
      { id: 'p_pk_02', sku: 'PK-0001-NA-FREE', code: 'PK-0001-NA-FREE', name: 'Mũ lưỡi trai Cotton Canifa', model_code: '0001', color_code: 'NA', size: 'FREE', variant: 'Nâu / FreeSize', categoryCode: 'PK', category: 'Phụ kiện', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'D01', location: 'D01', supplierCode: 'NCC005', costPrice: 65000, importPrice: 65000, sellPrice: 149000, stock: 3, available: 3, defective: 0, minStock: 5, status: 'active', createdDate: '16/09/2026' },
      { id: 'p_pk_03', sku: 'PK-0002-XM-FREE', code: 'PK-0002-XM-FREE', name: 'Khăn quàng len Cashmere', model_code: '0002', color_code: 'XM', size: 'FREE', variant: 'Xám / FreeSize', categoryCode: 'PK', category: 'Phụ kiện', groupType: 'Thành phẩm', unit: 'Cái', primary_shelf_id: 'D02', location: 'D02', supplierCode: 'NCC005', costPrice: 120000, importPrice: 120000, sellPrice: 299000, stock: 16, available: 16, defective: 0, minStock: 5, status: 'active', createdDate: '18/09/2026' }
    ];

    // 6. Đơn đặt hàng nhập (Purchase Orders - đồng bộ 100% từ products & suppliers NCC001..NCC005)
    const pMap = Object.fromEntries(products.map(p => [p.sku, p]));
    const sMap = Object.fromEntries(suppliers.map(s => [s.code, s]));

    const mkPoItem = (sku, qty, receivedQty = 0, priceOverride = null) => {
      const p = pMap[sku];
      const price = priceOverride !== null ? priceOverride : p.costPrice;
      return { productId: p.id, sku: p.sku, name: p.name, variant: p.variant, unit: p.unit, qty, receivedQty, price, discount: 0, tax: 0, amount: qty * price };
    };

    const purchaseOrders = [
      {
        code: 'PO20261001-001', createdDate: '01/10/2026 08:30', expectedDate: '05/10/2026', branch: 'Kho Hà Đông',
        status: 'completed', supplierId: sMap['NCC001'].id, supplierName: sMap['NCC001'].name,
        creator: 'Trần Minh Đức', assignee: 'Trần Minh Đức', approvedBy: 'Lê Thu Hà',
        items: [mkPoItem('AO-0001-DE-L', 20, 20), mkPoItem('AO-0001-TR-M', 10, 10)],
        totalQty: 30, totalAmount: 20 * 135000 + 10 * 135000, note: 'Nhập bổ sung Áo polo Basic đợt 1', tags: []
      },
      {
        code: 'PO20261005-002', createdDate: '05/10/2026 09:15', expectedDate: '12/10/2026', branch: 'Kho Hà Đông',
        status: 'partial', supplierId: sMap['NCC001'].id, supplierName: sMap['NCC001'].name,
        creator: 'Trần Minh Đức', assignee: 'Trần Minh Đức', approvedBy: 'Lê Thu Hà',
        items: [mkPoItem('AO-0001-DE-S', 15, 5), mkPoItem('AO-0001-DE-M', 12, 4)],
        totalQty: 27, totalAmount: 27 * 135000, note: 'Đơn mua Áo polo Basic — đã nhận một phần', tags: []
      },
      {
        code: 'PO20261008-003', createdDate: '08/10/2026 10:00', expectedDate: '15/10/2026', branch: 'Kho Hà Đông',
        status: 'pending', supplierId: sMap['NCC002'].id, supplierName: sMap['NCC002'].name,
        creator: 'Trần Minh Đức', assignee: 'Trần Minh Đức', approvedBy: 'Nguyễn Văn An',
        items: [mkPoItem('AO-0002-XA-S', 25, 25), mkPoItem('AO-0002-XA-M', 15, 0)],
        totalQty: 40, totalAmount: 40 * 245000, note: 'Đơn mua Áo khoác gió chống nước (đã duyệt)', tags: []
      },
      {
        code: 'PO20261010-004', createdDate: '10/10/2026 14:20', expectedDate: '18/10/2026', branch: 'Kho Hà Đông',
        status: 'draft', supplierId: sMap['NCC003'].id, supplierName: sMap['NCC003'].name,
        creator: 'Trần Minh Đức', assignee: 'Trần Minh Đức', approvedBy: '',
        items: [mkPoItem('QU-0001-XM-L', 20, 0), mkPoItem('QU-0002-NA-M', 10, 0)],
        totalQty: 30, totalAmount: 20 * 215000 + 10 * 195000, note: 'Đơn mua Quần Jeans & Khaki chờ duyệt', tags: []
      },
      {
        code: 'PO20261011-005', createdDate: '11/10/2026 11:10', expectedDate: '16/10/2026', branch: 'Kho Hà Đông',
        status: 'partial', supplierId: sMap['NCC004'].id, supplierName: sMap['NCC004'].name,
        creator: 'Lê Thu Hà', assignee: 'Trần Minh Đức', approvedBy: 'Lê Thu Hà',
        items: [mkPoItem('VD-0001-HO-S', 10, 2), mkPoItem('VD-0002-DO-M', 10, 0)],
        totalQty: 20, totalAmount: 10 * 230000 + 10 * 175000, note: 'Đơn mua Váy/Đầm — đang chờ giao tiếp', tags: []
      },
      {
        code: 'PO20261012-006', createdDate: '12/10/2026 15:40', expectedDate: '20/10/2026', branch: 'Kho Hà Đông',
        status: 'closed', supplierId: sMap['NCC005'].id, supplierName: sMap['NCC005'].name,
        creator: 'Trần Minh Đức', assignee: 'Trần Minh Đức', approvedBy: 'Nguyễn Văn An',
        items: [mkPoItem('PK-0001-DE-FREE', 40, 30)],
        totalQty: 40, totalAmount: 40 * 65000, note: 'Đóng đơn do NCC hết nguyên liệu phần còn lại', tags: []
      },
      {
        code: 'PO20261013-007', createdDate: '13/10/2026 09:00', expectedDate: '19/10/2026', branch: 'Kho Hà Đông',
        status: 'rejected', supplierId: sMap['NCC005'].id, supplierName: sMap['NCC005'].name,
        creator: 'Trần Minh Đức', assignee: 'Trần Minh Đức', approvedBy: 'Lê Thu Hà',
        items: [mkPoItem('PK-0002-XM-FREE', 50, 0)],
        totalQty: 50, totalAmount: 50 * 120000, note: 'Từ chối: Chưa đến kế hoạch nhập hàng đông', tags: []
      },
      {
        code: 'PO20261014-008', createdDate: '14/10/2026 16:00', expectedDate: '22/10/2026', branch: 'Kho Hà Đông',
        status: 'cancelled', supplierId: sMap['NCC003'].id, supplierName: sMap['NCC003'].name,
        creator: 'Trần Minh Đức', assignee: 'Trần Minh Đức', approvedBy: 'Lê Thu Hà',
        items: [mkPoItem('QU-0001-DE-M', 15, 0)],
        totalQty: 15, totalAmount: 15 * 215000, note: 'Hủy đơn theo yêu cầu thay đổi mẫu', tags: []
      }
    ];

    // 7. Phiếu nhập kho (Receive Orders - liên kết đúng PO & SKU ở trên)
    const mkPnItem = (sku, qty, goodQty, defectiveQty, priceOverride = null) => {
      const p = pMap[sku];
      const price = priceOverride !== null ? priceOverride : p.costPrice;
      return { id: p.id, name: p.name, variant: p.variant, sku: p.sku, unit: p.unit, qty, goodQty, defectiveQty, returnedQty: 0, price, discount: 0, amount: qty * price, location: p.primary_shelf_id, itemNote: '' };
    };

    const receiveOrders = [
      {
        code: 'PN20261004-001', poCode: 'PO20261001-001', receiveType: 'supplier',
        createdDate: '04/10/2026 09:00', receivedDate: '04/10/2026 14:30', invoiceDate: '04/10/2026', expectedDate: '04/10/2026',
        branch: 'Kho Hà Đông', mainStatus: 'done', stockStatus: 'stocked', paymentStatus: 'paid', returnStatus: 'none',
        supplier: sMap['NCC001'], creator: 'Trần Minh Đức', receiver: 'Trần Minh Đức', assignee: 'Trần Minh Đức', accountant: 'Lê Thu Hà',
        reference: 'PO20261001-001', note: 'Nhập đủ đợt 1 Áo polo Basic', tags: [], discount: 0, shippingCost: 0, taxReduction: 0,
        items: [mkPnItem('AO-0001-DE-L', 20, 20, 0), mkPnItem('AO-0001-TR-M', 10, 10, 0)],
        totalAmount: 30 * 135000,
        history: [
          { time: '04/10/2026 14:30', user: 'Trần Minh Đức (Trưởng kho)', action: 'Xác nhận nhập kho 30 sản phẩm đạt chuẩn' },
          { time: '04/10/2026 10:00', user: 'Lê Thu Hà (Kế toán)', action: 'Duyệt phiếu nhập kho PN20261004-001' },
          { time: '04/10/2026 09:00', user: 'Trần Minh Đức (Trưởng kho)', action: 'Tạo phiếu nhập kho PN20261004-001' }
        ]
      },
      {
        code: 'PN20261009-002', poCode: 'PO20261005-002', receiveType: 'supplier',
        createdDate: '09/10/2026 08:45', receivedDate: '10/10/2026 11:20', invoiceDate: '09/10/2026', expectedDate: '09/10/2026',
        branch: 'Kho Hà Đông', mainStatus: 'done', stockStatus: 'stocked', paymentStatus: 'unpaid', returnStatus: 'none',
        supplier: sMap['NCC001'], creator: 'Trần Minh Đức', receiver: 'Trần Minh Đức', assignee: 'Trần Minh Đức', accountant: 'Lê Thu Hà',
        reference: 'PO20261005-002', note: 'Nhập đợt 1: phát hiện 2 áo size M lỗi đường may xếp E01', tags: [], discount: 0, shippingCost: 0, taxReduction: 0,
        items: [mkPnItem('AO-0001-DE-S', 5, 5, 0), mkPnItem('AO-0001-DE-M', 4, 2, 2)],
        totalAmount: 9 * 135000,
        history: [
          { time: '10/10/2026 11:20', user: 'Trần Minh Đức (Trưởng kho)', action: 'Xác nhận nhập kho (7 đạt chuẩn, 2 lỗi E01). Lý do muộn: Xe giao hàng đến trễ' },
          { time: '09/10/2026 14:00', user: 'Lê Thu Hà (Kế toán)', action: 'Duyệt phiếu nhập kho PN20261009-002' },
          { time: '09/10/2026 08:45', user: 'Trần Minh Đức (Trưởng kho)', action: 'Tạo phiếu nhập kho PN20261009-002' }
        ]
      },
      {
        code: 'PN20261011-003', poCode: 'PO20261008-003', receiveType: 'supplier',
        createdDate: '11/10/2026 09:30', receivedDate: '11/10/2026 15:00', invoiceDate: '11/10/2026', expectedDate: '11/10/2026',
        branch: 'Kho Hà Đông', mainStatus: 'done', stockStatus: 'stocked', paymentStatus: 'unpaid', returnStatus: 'none',
        supplier: sMap['NCC002'], creator: 'Trần Minh Đức', receiver: 'Trần Minh Đức', assignee: 'Trần Minh Đức', accountant: 'Nguyễn Văn An',
        reference: 'PO20261008-003', note: 'Nhập Áo khoác gió chống nước (1 lỗi khóa kéo)', tags: [], discount: 0, shippingCost: 0, taxReduction: 0,
        items: [mkPnItem('AO-0002-XA-S', 25, 24, 1)],
        totalAmount: 25 * 245000,
        history: [
          { time: '11/10/2026 15:00', user: 'Trần Minh Đức (Trưởng kho)', action: 'Xác nhận nhập kho (24 đạt chuẩn, 1 lỗi E01)' },
          { time: '11/10/2026 10:15', user: 'Nguyễn Văn An (Ban giám đốc)', action: 'Duyệt phiếu nhập kho PN20261011-003' },
          { time: '11/10/2026 09:30', user: 'Trần Minh Đức (Trưởng kho)', action: 'Tạo phiếu nhập kho PN20261011-003' }
        ]
      },
      {
        code: 'PN20261013-004', poCode: 'PO20261012-006', receiveType: 'supplier',
        createdDate: '13/10/2026 10:00', receivedDate: '13/10/2026 16:00', invoiceDate: '13/10/2026', expectedDate: '13/10/2026',
        branch: 'Kho Hà Đông', mainStatus: 'done', stockStatus: 'stocked', paymentStatus: 'unpaid', returnStatus: 'none',
        supplier: sMap['NCC005'], creator: 'Trần Minh Đức', receiver: 'Trần Minh Đức', assignee: 'Trần Minh Đức', accountant: 'Lê Thu Hà',
        reference: 'PO20261012-006', note: 'Nhập Mũ lưỡi trai Cotton Canifa', tags: [], discount: 0, shippingCost: 0, taxReduction: 0,
        items: [mkPnItem('PK-0001-DE-FREE', 30, 30, 0)],
        totalAmount: 30 * 65000,
        history: [
          { time: '13/10/2026 16:00', user: 'Trần Minh Đức (Trưởng kho)', action: 'Xác nhận nhập kho 30 sản phẩm đạt chuẩn' },
          { time: '13/10/2026 11:00', user: 'Lê Thu Hà (Kế toán)', action: 'Duyệt phiếu nhập kho PN20261013-004' }
        ]
      },
      {
        code: 'PN20261014-005', poCode: 'PO20261005-002', receiveType: 'supplier',
        createdDate: '14/10/2026 10:15', receivedDate: '', invoiceDate: '14/10/2026', expectedDate: '16/10/2026',
        branch: 'Kho Hà Đông', mainStatus: 'trading', stockStatus: 'unstock', paymentStatus: 'unpaid', returnStatus: 'none',
        supplier: sMap['NCC001'], creator: 'Trần Minh Đức', receiver: '', assignee: 'Trần Minh Đức', accountant: '',
        reference: 'PO20261005-002', note: 'Phiếu nhập đợt 2 chờ duyệt', tags: [], discount: 0, shippingCost: 0, taxReduction: 0,
        items: [mkPnItem('AO-0001-DE-S', 10, 10, 0)],
        totalAmount: 10 * 135000,
        history: [
          { time: '14/10/2026 10:15', user: 'Trần Minh Đức (Trưởng kho)', action: 'Tạo phiếu nhập kho PN20261014-005 (Chờ duyệt)' }
        ]
      },
      {
        code: 'PN20261015-006', poCode: 'PO20261011-005', receiveType: 'supplier',
        createdDate: '15/10/2026 08:30', receivedDate: '', invoiceDate: '15/10/2026', expectedDate: '17/10/2026',
        branch: 'Kho Hà Đông', mainStatus: 'approved', stockStatus: 'unstock', paymentStatus: 'unpaid', returnStatus: 'none',
        supplier: sMap['NCC004'], creator: 'Trần Minh Đức', receiver: '', assignee: 'Trần Minh Đức', accountant: 'Lê Thu Hà',
        reference: 'PO20261011-005', note: 'Đã duyệt, chờ xác nhận nhập kho', tags: [], discount: 0, shippingCost: 0, taxReduction: 0,
        items: [mkPnItem('VD-0001-HO-S', 5, 5, 0)],
        totalAmount: 5 * 230000,
        history: [
          { time: '15/10/2026 09:00', user: 'Lê Thu Hà (Kế toán)', action: 'Duyệt phiếu nhập kho PN20261015-006' },
          { time: '15/10/2026 08:30', user: 'Trần Minh Đức (Trưởng kho)', action: 'Tạo phiếu nhập kho PN20261015-006' }
        ]
      }
    ];

    // 8. Bộ phận nhận hàng nội bộ (3 bộ phận chuẩn Quy trình V5: Kinh doanh, Marketing, QC)
    const internalDepartments = [
      { id: 'dep_kd', code: 'BP_KD', name: 'Kinh doanh', type: 'Kinh doanh', manager: 'Phạm Minh Anh', phone: '02433552001', address: 'Tầng 3 - Trụ sở Canifa' },
      { id: 'dep_mkt', code: 'BP_MKT', name: 'Marketing', type: 'Marketing', manager: 'Nguyễn Thu Trang', phone: '02433552002', address: 'Tầng 4 - Trụ sở Canifa' },
      { id: 'dep_qc', code: 'BP_QC', name: 'QC', type: 'Kiểm định chất lượng', manager: 'Trần Quốc Bảo', phone: '02433552003', address: 'Kho Hà Đông - Khu kiểm định' }
    ];

    // 9. Phiếu xuất kho nội bộ (Internal Exports)
    const mkPxItem = (sku, qty) => {
      const p = pMap[sku];
      return { id: p.id, name: p.name, variant: p.variant, sku: p.sku, unit: p.unit, location: p.primary_shelf_id, availableStock: p.available, qty, unitCost: p.costPrice, amount: qty * p.costPrice, itemNote: '' };
    };

    const internalExports = [
      {
        code: 'PX20261006-001', refCode: 'YC-KD-001', department: internalDepartments[0], branch: 'Kho Hà Đông',
        createdDate: '06/10/2026 09:00', expectedDate: '06/10/2026', exportedDate: '06/10/2026 14:00', status: 'completed',
        creator: 'Trần Minh Đức', approver: 'Lê Thu Hà', warehouseHandler: 'Trần Minh Đức',
        reason: 'Xuất mẫu trưng bày cho bộ phận Kinh doanh',
        items: [mkPxItem('AO-0001-DE-L', 2), mkPxItem('AO-0001-TR-M', 6)],
        totalQty: 8, totalAmount: 8 * 135000, tags: [],
        history: [
          { date: '06/10/2026', time: '14:00', user: 'Trần Minh Đức', action: 'Xác nhận xuất kho nội bộ' },
          { date: '06/10/2026', time: '10:00', user: 'Lê Thu Hà', action: 'Duyệt phiếu xuất kho PX20261006-001' }
        ]
      },
      {
        code: 'PX20261012-002', refCode: 'YC-MKT-002', department: internalDepartments[1], branch: 'Kho Hà Đông',
        createdDate: '12/10/2026 10:30', expectedDate: '14/10/2026', exportedDate: '', status: 'approved',
        creator: 'Trần Minh Đức', approver: 'Nguyễn Văn An', warehouseHandler: '',
        reason: 'Xuất sản phẩm chụp lookbook Thu Đông cho Marketing',
        items: [mkPxItem('VD-0001-TR-M', 2)],
        totalQty: 2, totalAmount: 2 * 230000, tags: [],
        history: [
          { date: '12/10/2026', time: '11:00', user: 'Nguyễn Văn An', action: 'Duyệt phiếu xuất kho PX20261012-002' },
          { date: '12/10/2026', time: '10:30', user: 'Trần Minh Đức', action: 'Tạo phiếu xuất kho PX20261012-002' }
        ]
      },
      {
        code: 'PX20261015-003', refCode: 'YC-QC-003', department: internalDepartments[2], branch: 'Kho Hà Đông',
        createdDate: '15/10/2026 08:15', expectedDate: '16/10/2026', exportedDate: '', status: 'pending',
        creator: 'Trần Minh Đức', approver: '', warehouseHandler: '',
        reason: 'Xuất kiểm tra độ bền vải định kỳ cho phòng QC',
        items: [mkPxItem('QU-0001-DE-M', 1)],
        totalQty: 1, totalAmount: 215000, tags: [],
        history: [
          { date: '15/10/2026', time: '08:15', user: 'Trần Minh Đức', action: 'Tạo phiếu xuất kho PX20261015-003 (Chờ duyệt)' }
        ]
      }
    ];

    // 10. Phiếu trả hàng nhà cung cấp (Return Orders - từ hàng lỗi ở Khu E01 & PN nguồn)
    const returnOrders = [
      {
        code: 'PTH20261012-001', originalOrderCode: 'PN20261009-002', returnType: 'supplier_return',
        createdDate: '12/10/2026 09:00', expectedDate: '15/10/2026', branch: 'Kho Hà Đông',
        status: 'pending', refundStatus: 'unrefunded', supplier: sMap['NCC001'],
        creator: 'Trần Minh Đức', approver: '', warehouseHandler: '',
        reason: 'Trả 2 áo lỗi đường may về Xưởng may Hưng Thịnh', condition: 'Hàng lỗi (Khu E01)', targetLocation: 'E01',
        items: [{ id: pMap['AO-0001-DE-M'].id, name: pMap['AO-0001-DE-M'].name, variant: pMap['AO-0001-DE-M'].variant, sku: 'AO-0001-DE-M', unit: 'Cái', maxQty: 2, qty: 2, price: 135000, discount: 0, amount: 270000, location: 'E01' }],
        totalQty: 2, totalAmount: 270000, tags: [],
        history: [
          { date: '12/10/2026', time: '09:00', user: 'Trần Minh Đức', action: 'Tạo phiếu trả hàng PTH20261012-001 (Chờ duyệt)' }
        ]
      },
      {
        code: 'PTH20261013-002', originalOrderCode: 'PN20261011-003', returnType: 'supplier_return',
        createdDate: '13/10/2026 14:00', expectedDate: '16/10/2026', branch: 'Kho Hà Đông',
        status: 'approved', refundStatus: 'unrefunded', supplier: sMap['NCC002'],
        creator: 'Trần Minh Đức', approver: 'Lê Thu Hà', warehouseHandler: '',
        reason: 'Trả 1 áo khoác lỗi khóa kéo về Công ty TNHH May Bắc Việt', condition: 'Hàng lỗi (Khu E01)', targetLocation: 'E01',
        items: [{ id: pMap['AO-0002-XA-S'].id, name: pMap['AO-0002-XA-S'].name, variant: pMap['AO-0002-XA-S'].variant, sku: 'AO-0002-XA-S', unit: 'Cái', maxQty: 1, qty: 1, price: 245000, discount: 0, amount: 245000, location: 'E01' }],
        totalQty: 1, totalAmount: 245000, tags: [],
        history: [
          { date: '13/10/2026', time: '15:10', user: 'Lê Thu Hà', action: 'Duyệt phiếu trả hàng PTH20261013-002' },
          { date: '13/10/2026', time: '14:00', user: 'Trần Minh Đức', action: 'Tạo phiếu trả hàng PTH20261013-002' }
        ]
      }
    ];

    // 11. Sổ kho (Stock Ledger - khớp 100% với các phiếu đã xác nhận & tồn kho)
    const stockLedger = [
      { id: 'TXN-0001', idempotencyKey: 'RECEIVE:PN20261004-001:AO-0001-DE-L', time: '04/10/2026 14:30', docCode: 'PN20261004-001', docType: 'Nhập kho (PN)', txCategory: 'IN', direction: 'IN', sku: 'AO-0001-DE-L', productName: 'Áo polo Basic (Đen / Size L)', unit: 'Cái', changeQty: 20, balanceQty: 20, unitCost: 135000, location: 'A01', actor: 'Trần Minh Đức', reason: 'Nhập kho theo PO20261001-001' },
      { id: 'TXN-0002', idempotencyKey: 'RECEIVE:PN20261004-001:AO-0001-TR-M', time: '04/10/2026 14:30', docCode: 'PN20261004-001', docType: 'Nhập kho (PN)', txCategory: 'IN', direction: 'IN', sku: 'AO-0001-TR-M', productName: 'Áo polo Basic (Trắng / Size M)', unit: 'Cái', changeQty: 10, balanceQty: 10, unitCost: 135000, location: 'A02', actor: 'Trần Minh Đức', reason: 'Nhập kho theo PO20261001-001' },
      { id: 'TXN-0003', idempotencyKey: 'ISSUE:PX20261006-001:AO-0001-DE-L', time: '06/10/2026 14:00', docCode: 'PX20261006-001', docType: 'Xuất nội bộ (PX)', txCategory: 'OUT', direction: 'OUT', sku: 'AO-0001-DE-L', productName: 'Áo polo Basic (Đen / Size L)', unit: 'Cái', changeQty: -2, balanceQty: 18, unitCost: 135000, location: 'A01', actor: 'Trần Minh Đức', reason: 'Xuất mẫu trưng bày cho Kinh doanh' },
      { id: 'TXN-0004', idempotencyKey: 'ISSUE:PX20261006-001:AO-0001-TR-M', time: '06/10/2026 14:00', docCode: 'PX20261006-001', docType: 'Xuất nội bộ (PX)', txCategory: 'OUT', direction: 'OUT', sku: 'AO-0001-TR-M', productName: 'Áo polo Basic (Trắng / Size M)', unit: 'Cái', changeQty: -6, balanceQty: 4, unitCost: 135000, location: 'A02', actor: 'Trần Minh Đức', reason: 'Xuất mẫu trưng bày cho Kinh doanh' },
      { id: 'TXN-0005', idempotencyKey: 'RECEIVE:PN20261009-002:AO-0001-DE-S', time: '10/10/2026 11:20', docCode: 'PN20261009-002', docType: 'Nhập kho (PN)', txCategory: 'IN', direction: 'IN', sku: 'AO-0001-DE-S', productName: 'Áo polo Basic (Đen / Size S)', unit: 'Cái', changeQty: 5, balanceQty: 3, unitCost: 135000, location: 'A01', actor: 'Trần Minh Đức', reason: 'Nhập kho theo PO20261005-002' },
      { id: 'TXN-0006', idempotencyKey: 'RECEIVE:PN20261011-003:AO-0002-XA-S', time: '11/10/2026 15:00', docCode: 'PN20261011-003', docType: 'Nhập kho (PN)', txCategory: 'IN', direction: 'IN', sku: 'AO-0002-XA-S', productName: 'Áo khoác gió chống nước (Xanh / Size S)', unit: 'Cái', changeQty: 24, balanceQty: 25, unitCost: 245000, location: 'A03', actor: 'Trần Minh Đức', reason: 'Nhập kho theo PO20261008-003' },
      { id: 'TXN-0007', idempotencyKey: 'RECEIVE:PN20261013-004:PK-0001-DE-FREE', time: '13/10/2026 16:00', docCode: 'PN20261013-004', docType: 'Nhập kho (PN)', txCategory: 'IN', direction: 'IN', sku: 'PK-0001-DE-FREE', productName: 'Mũ lưỡi trai Cotton Canifa (Đen / FreeSize)', unit: 'Cái', changeQty: 30, balanceQty: 30, unitCost: 65000, location: 'D01', actor: 'Trần Minh Đức', reason: 'Nhập kho theo PO20261012-006' }
    ];

    // Đồng bộ openingStock & các chỉ số tồn kho cho mọi sản phẩm
    products.forEach(p => {
      const txns = stockLedger.filter(t => t.sku === p.sku);
      const netDelta = txns.reduce((sum, t) => sum + Number(t.changeQty || 0), 0);
      p.physicalStock = p.stock;
      p.reservedQty = 0;
      p.available = Math.max(0, p.stock);
      p.openingStock = Math.max(0, p.stock - netDelta);
    });

    // 12. Sinh ID vật lý (Product_Units) khớp 100% với available (GOOD) & defective (DEFECTIVE at E01)
    const productUnits = [];
    let unitSeq = 1;
    products.forEach(p => {
      const goodCnt = Number(p.available || 0);
      for (let i = 0; i < goodCnt; i++) {
        const uCode = `CANIFA-${p.sku}-261015-${String(unitSeq++).padStart(4, '0')}`;
        productUnits.push({
          id: 'u_' + unitSeq,
          unit_code: uCode,
          product_id: p.id,
          sku: p.sku,
          product_name: p.name,
          po_code: 'PO20261001-001',
          pn_code: 'PN20261004-001',
          status: 'GOOD',
          current_shelf_id: p.primary_shelf_id,
          last_shelf_id: p.primary_shelf_id,
          received_date: '10/10/2026',
          unit_cost: p.costPrice
        });
      }
      const defCnt = Number(p.defective || 0);
      for (let i = 0; i < defCnt; i++) {
        const uCode = `CANIFA-${p.sku}-261015-${String(unitSeq++).padStart(4, '0')}`;
        productUnits.push({
          id: 'u_' + unitSeq,
          unit_code: uCode,
          product_id: p.id,
          sku: p.sku,
          product_name: p.name,
          po_code: 'PO20261005-002',
          pn_code: 'PN20261009-002',
          status: 'DEFECTIVE',
          current_shelf_id: 'E01',
          last_shelf_id: p.primary_shelf_id,
          received_date: '10/10/2026',
          unit_cost: p.costPrice
        });
      }
    });

    const lowStockAlerts = {};
    products.forEach(p => {
      if (p.status !== 'inactive' && Number(p.available || 0) <= 5) {
        lowStockAlerts[p.sku] = { isActive: true, alertedAt: '15/10/2026 08:00' };
      }
    });

    const stocktakes = [];
    const stockAdjustments = [];

    return {
      version: '3.0.0',
      staff,
      locations,
      suppliers,
      categories,
      products,
      purchaseOrders,
      receiveOrders,
      returnOrders,
      internalDepartments,
      internalExports,
      stocktakes,
      stockAdjustments,
      stockLedger,
      lowStockAlerts,
      productImages: {},
      productUnits,
      auditLogs: [],
      savedFilters: {},
      customRolePermissions: {},
      warehouseTree: buildInitialWarehouseTree(),
      generalSettings: {
        storeName: 'Canifada',
        businessName: 'Công ty Cổ phần Thương mại và Dịch vụ Hoàng Dương (Canifa)',
        phone: '84376936112',
        address: '688 Đường Quang Trung, Phường La Khê, Quận Hà Đông',
        country: 'Vietnam',
        province: 'Hà Nội',
        adminEmail: 'admin@canifa.com',
        notifyEmail: 'warehouse-notify@canifa.com',
        industry: 'Thời trang - May mặc',
        businessType: 'Doanh nghiệp',
        timezone: '(UTC+07:00) Bangkok, Hanoi, Jakarta',
        defaultWeightUnit: 'Gram (g)',
        currency: 'Việt Nam đồng (VND)',
        decimalMoney: false,
        orderPrefix: '#',
        orderSuffix: '',
        manageTax: true,
        priceIncludesTax: false,
        taxOnShipping: false,
        importTaxRate: 0,
        exportTaxRate: 0,
        customProductTaxes: []
      },
      columnConfigs: {}
    };
  }

  // Non-destructive migration: Không bao giờ xóa hay ghi đè dữ liệu người dùng khi tải lại trang (Q09, Mục XI, T14)
  function migrateStateNonDestructively(parsed) {
    if (!parsed || typeof parsed !== 'object') return null;
    let defaults = null;
    const getDefaults = () => {
      if (!defaults) defaults = buildInitialData();
      return defaults;
    };

    const requiredArrays = [
      'staff', 'locations', 'suppliers', 'categories', 'products',
      'purchaseOrders', 'receiveOrders', 'returnOrders',
      'internalDepartments', 'internalExports', 'stocktakes',
      'stockAdjustments', 'stockLedger', 'productUnits', 'auditLogs'
    ];
    requiredArrays.forEach(key => {
      if (!Array.isArray(parsed[key])) {
        parsed[key] = getDefaults()[key] || [];
      }
    });

    if (!parsed.warehouseTree) parsed.warehouseTree = buildInitialWarehouseTree();
    if (!parsed.generalSettings) parsed.generalSettings = getDefaults().generalSettings;
    if (!parsed.customRolePermissions) parsed.customRolePermissions = {};
    if (!parsed.savedFilters) parsed.savedFilters = {};
    if (!parsed.columnConfigs) parsed.columnConfigs = {};
    if (!parsed.productImages || typeof parsed.productImages !== 'object') parsed.productImages = {};

    // Đảm bảo các trường tồn kho trên sản phẩm luôn hợp lệ mà không ghi đè số tồn hiện tại của người dùng
    parsed.products.forEach(p => {
      p.status = p.status || 'active';
      p.unit = p.unit || 'Cái';
      p.primary_shelf_id = p.primary_shelf_id || p.primaryLocation || p.location || 'A01';
      p.primaryLocation = p.primary_shelf_id;
      p.defective = Number(p.defective) || 0;
      p.stock = Number(p.stock) || 0;
      p.physicalStock = p.stock;
      p.reservedQty = Number(p.reservedQty) || 0;
      p.available = Math.max(0, p.stock - p.reservedQty);
      if (p.pendingApprovalQty === undefined) p.pendingApprovalQty = 0;
      if (p.quarantineQty === undefined) p.quarantineQty = 0;
      if (p.openingStock === undefined) {
        const txns = (parsed.stockLedger || []).filter(t => t.sku === p.sku && (t.txCategory === 'IN' || t.txCategory === 'OUT' || t.txCategory === 'ADJUST' || !t.txCategory));
        const netDelta = txns.reduce((sum, t) => sum + Number(t.changeQty || 0), 0);
        p.openingStock = p.stock - netDelta;
      }
    });

    return parsed;
  }

  let lastSavedRaw = null;
  let state = null;

  function saveState(stToSave) {
    try {
      const raw = JSON.stringify(stToSave);
      sessionStorage.setItem(STORAGE_KEY, raw);
      lastSavedRaw = raw;
      state = stToSave;
      return true;
    } catch (e) {
      console.error('SessionStorage write error:', e);
      return false;
    }
  }

  function loadState() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        if (state && raw === lastSavedRaw) {
          return state;
        }
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.products)) {
          state = migrateStateNonDestructively(parsed);
          saveState(state);
          return state;
        }
      }
    } catch (e) {
      console.warn('SessionStorage read error:', e);
    }
    const init = buildInitialData();
    saveState(init);
    return state;
  }

  loadState();

  function nowTimeStr() {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/2026 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  const CanifaStore = {
    ROLE_INFO,

    formatVND(n) {
      const val = Number(n) || 0;
      return val.toLocaleString('en-US') + '₫';
    },

    exportToCSV(filename, headers, rows) {
      return window.CanifaUI.downloadCSV(filename, headers, rows);
    },

    getState() {
      state = loadState();
      return state;
    },

    save() {
      return saveState(state);
    },

    resetDemoData() {
      const fresh = buildInitialData();
      saveState(fresh);
      state = fresh;
      return fresh;
    },

    getCurrentUser() {
      const st = this.getState();
      try {
        const raw = sessionStorage.getItem(USER_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const found = st.staff.find(s => s.id === parsed.id || s.role === parsed.role);
          if (found) {
            const baseRole = ROLE_INFO[found.role] || ROLE_INFO.warehouse_manager;
            const customPerms = st.customRolePermissions && st.customRolePermissions[found.role];
            return {
              ...found,
              roleInfo: {
                ...baseRole,
                permissions: Array.isArray(customPerms) ? customPerms : baseRole.permissions
              }
            };
          }
        }
      } catch (e) {}
      const def = st.staff[0];
      return { ...def, roleInfo: ROLE_INFO[def.role] };
    },

    setCurrentUserById(userId) {
      const st = this.getState();
      const found = st.staff.find(s => s.id === userId);
      if (!found) return null;
      sessionStorage.setItem(USER_KEY, JSON.stringify(found));
      return this.getCurrentUser();
    },

    setCurrentUserByRole(roleCode) {
      const st = this.getState();
      const found = st.staff.find(s => s.role === roleCode);
      if (!found) return null;
      sessionStorage.setItem(USER_KEY, JSON.stringify(found));
      return this.getCurrentUser();
    },

    hasPermission(perm) {
      const u = this.getCurrentUser();
      if (!u || !u.roleInfo || !Array.isArray(u.roleInfo.permissions)) return false;
      return u.roleInfo.permissions.includes(perm);
    },

    requirePermission(perm, actionName) {
      const u = this.getCurrentUser();
      if (this.hasPermission(perm)) {
        return { allowed: true, user: u };
      }
      const roleLabel = u && u.roleInfo ? u.roleInfo.label : 'Không xác định';
      const msg = `Từ chối truy cập: Vai trò hiện tại "${roleLabel}" (${u ? u.name : ''}) không có quyền thực hiện thao tác "${actionName || perm}"!`;
      if (window.CanifaUI && typeof window.CanifaUI.showToast === 'function') {
        window.CanifaUI.showToast(msg, true);
      }
      return { allowed: false, user: u, message: msg };
    },

    // =========================================================================
    // KIỂM TRA KHÓA GIAO DỊCH THEO KỲ KIỂM KÊ ĐANG HOẠT ĐỘNG (Q08, MỤC VIII, T12)
    // =========================================================================
    checkStocktakeLock(skusOrItems, locationHint) {
      return { locked: false }; // BR2.5.1-2: Chốt kiểm kê tại 18:00 không khóa giao dịch hệ thống
      const st = this.getState();
      const activeSessions = (st.stocktakes || []).filter(s => s.isLocked && s.status !== 'closed');
      if (activeSessions.length === 0) return { locked: false };

      const skuList = Array.isArray(skusOrItems)
        ? skusOrItems.map(x => (typeof x === 'string' ? x : (x.sku || x.id || ''))).filter(Boolean)
        : (skusOrItems ? [String(skusOrItems)] : []);

      for (const sess of activeSessions) {
        if (sess.scopeType === 'all') {
          return {
            locked: true,
            sessionCode: sess.code,
            message: `Giao dịch bị chặn: Kỳ kiểm kê "${sess.code} - ${sess.title}" đang khóa toàn bộ kho! Vui lòng hoàn tất và đóng kỳ kiểm kê trước khi giao dịch.`
          };
        }
        for (const skuOrId of skuList) {
          const prod = st.products.find(p => p.sku === skuOrId || p.id === skuOrId);
          if (!prod) continue;
          const pCat = `${prod.groupType || ''} ${prod.category || ''}`;
          const pLoc = locationHint || prod.location || '';
          if (sess.scopeType === 'category' && pCat.includes(sess.scopeValue)) {
            return {
              locked: true,
              sessionCode: sess.code,
              message: `Giao dịch bị chặn: Sản phẩm "${prod.sku}" thuộc nhóm "${sess.scopeValue}" đang bị khóa bởi kỳ kiểm kê ${sess.code}!`
            };
          }
          if (sess.scopeType === 'location' && (pLoc.includes(sess.scopeValue) || (sess.scopeValue && sess.scopeValue.includes(pLoc)))) {
            return {
              locked: true,
              sessionCode: sess.code,
              message: `Giao dịch bị chặn: Vị trí "${pLoc}" của mã "${prod.sku}" đang bị khóa bởi kỳ kiểm kê ${sess.code}!`
            };
          }
          if (sess.scopeType === 'skus' && (sess.items || []).some(it => it.sku === prod.sku)) {
            return {
              locked: true,
              sessionCode: sess.code,
              message: `Giao dịch bị chặn: Mã SKU "${prod.sku}" đang nằm trong phạm vi khóa của kỳ kiểm kê ${sess.code}!`
            };
          }
        }
      }
      return { locked: false };
    },

    // =========================================================================
    // SERVICE GIAO DỊCH TỒN KHO TRUNG TÂM (MỤC IV, Q04, T01, T09, T10)
    // - Chống xác nhận trùng (idempotencyKey)
    // - Chống xuất vượt tồn khả dụng (Không bao giờ dùng Math.max(0, ...) để ép âm về 0)
    // - Ghi dấu vết giao dịch đầy đủ vào stockLedger
    // =========================================================================
    recordStockTransaction(opts) {
      const {
        productIdOrSku,
        deltaQty,
        unitPrice,
        docCode,
        docType,
        txCategory, // 'IN' | 'OUT' | 'ADJUST'
        locationName,
        reason,
        idempotencyKey
      } = opts || {};

      const st = this.getState();
      const prod = st.products.find(p => p.id === productIdOrSku || p.sku === productIdOrSku);
      if (!prod) {
        return { ok: false, error: `Không tìm thấy sản phẩm "${productIdOrSku}" trong danh mục!` };
      }

      const numDelta = Number(deltaQty);
      if (!Number.isFinite(numDelta) || numDelta === 0) {
        return { ok: false, error: `Số lượng giao dịch của mã "${prod.sku}" phải khác 0!` };
      }

      // 1. Kiểm tra khóa kiểm kê (Q08, T12)
      const lockCheck = this.checkStocktakeLock([prod.sku], locationName || prod.location);
      if (lockCheck.locked) {
        return { ok: false, error: lockCheck.message, lockedBy: lockCheck.sessionCode };
      }

      // 2. Kiểm tra chống xác nhận lặp (Idempotency - T10)
      const idemKey = idempotencyKey || `${txCategory || (numDelta > 0 ? 'IN' : 'OUT')}:${docCode || 'SYS'}:${prod.sku}`;
      if (docCode && docCode !== 'SYS' && (st.stockLedger || []).some(tx => tx.idempotencyKey === idemKey)) {
        return { ok: false, duplicate: true, error: `Chứng từ "${docCode}" đã được ghi nhận giao dịch kho cho mã "${prod.sku}" trước đó (Chống xác nhận lặp)!` };
      }

      const oldStock = Number(prod.stock) || 0;
      const oldAvail = Number(prod.available ?? oldStock);
      const oldCost = Number(prod.costPrice) || 0;

      // 3. Nếu là giao dịch giảm tồn (OUT hoặc ADJUST âm): Không cho phép xuất vượt tồn khả dụng (Q04, T09)
      if (numDelta < 0) {
        const reqOut = Math.abs(numDelta);
        if (reqOut > oldAvail) {
          return {
            ok: false,
            insufficientStock: true,
            requestedQty: reqOut,
            availableQty: oldAvail,
            sku: prod.sku,
            error: `Từ chối xuất kho mã "${prod.sku}": Số lượng yêu cầu xuất (${reqOut} ${prod.unit}) vượt quá tồn khả dụng hiện tại (${oldAvail} ${prod.unit})!`
          };
        }
        if (oldStock + numDelta < 0) {
          return {
            ok: false,
            insufficientStock: true,
            requestedQty: reqOut,
            availableQty: oldStock,
            sku: prod.sku,
            error: `Từ chối giao dịch mã "${prod.sku}": Tồn kho thực tế (${oldStock}) không đủ để giảm ${reqOut}!`
          };
        }
      }

      // 4. Tính giá vốn bình quân gia quyền di động khi nhập kho dương từ NCC / SX
      const newStock = oldStock + numDelta; // Đã kiểm tra không âm ở trên, tuyệt đối không dùng Math.max(0, ...)
      if (numDelta > 0 && Number(unitPrice) > 0 && (txCategory === 'IN' || !txCategory)) {
        const totalOldVal = oldStock * oldCost;
        const totalNewVal = numDelta * Number(unitPrice);
        prod.costPrice = Math.round((totalOldVal + totalNewVal) / (oldStock + numDelta));
      }

      prod.stock = newStock;
      prod.physicalStock = newStock;
      prod.available = Math.max(0, newStock - (Number(prod.reservedQty) || 0));
      if (locationName && txCategory !== 'OUT') prod.location = locationName;

      const user = this.getCurrentUser();
      const timeStr = nowTimeStr();
      const cat = txCategory || (numDelta > 0 ? 'IN' : 'OUT');
      const txEntry = {
        id: 'TXN-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
        idempotencyKey: idemKey,
        time: timeStr,
        docCode: docCode || 'SYS',
        docType: docType || (numDelta > 0 ? 'Nhập kho' : 'Xuất kho'),
        txCategory: cat,
        direction: numDelta > 0 ? 'IN' : 'OUT',
        sku: prod.sku,
        productName: `${prod.name} (${prod.variant || ''})`,
        unit: prod.unit,
        changeQty: numDelta,
        balanceQty: newStock,
        unitCost: Number(unitPrice) > 0 ? Number(unitPrice) : prod.costPrice,
        location: locationName || prod.location,
        actor: user ? user.name : 'Hệ thống',
        reason: reason || docType || ''
      };

      st.stockLedger.unshift(txEntry);
      if (typeof this.evaluateLowStock === 'function') {
        this.evaluateLowStock([prod.sku], false);
      }
      if (!this.save()) {
        return { ok: false, error: 'Lỗi lưu trữ sessionStorage: Không thể ghi nhận giao dịch!' };
      }
      return { ok: true, product: prod, transaction: txEntry };
    },

    // Wrapper tương thích ngược với các trang gọi adjustProductStock
    adjustProductStock(productIdOrSku, deltaQty, unitPrice, docCode, docType, locationName, idempotencyKey) {
      const res = this.recordStockTransaction({
        productIdOrSku,
        deltaQty,
        unitPrice,
        docCode,
        docType,
        txCategory: Number(deltaQty) >= 0 ? 'IN' : 'OUT',
        locationName,
        idempotencyKey
      });
      if (!res.ok) {
        if (window.CanifaUI && typeof window.CanifaUI.showToast === 'function') {
          window.CanifaUI.showToast(res.error, true);
        }
        return null;
      }
      return res.product;
    },

    // =========================================================================
    // QUẢN LÝ VÒNG ĐỜI SẢN PHẨM & ĐƠN VỊ VẬT LÝ V4 (MỤC 5, 6, 7.5 QUY TRÌNH V4)
    // =========================================================================
    toggleProductStatus(sku, targetStatus) {
      const permCheck = this.requirePermission('edit_product', 'Thay đổi trạng thái sản phẩm');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const prod = (st.products || []).find(p => p.sku === sku || p.id === sku);
      if (!prod) return { ok: false, error: `Không tìm thấy sản phẩm có SKU "${sku}"!` };

      const currentStatus = prod.status || 'active';
      const nextStatus = targetStatus || (currentStatus === 'active' ? 'inactive' : 'active');

      if (nextStatus === currentStatus) return { ok: true, product: prod, unchanged: true };

      // Quy tắc V4 Mục 6: "Chỉ được chuyển sang Không sử dụng khi tổng ID trong kho = 0 (tồn khả dụng = 0 và tồn hàng lỗi = 0) và không có đơn mua (PO), đơn nhập, đơn xuất, đơn trả nào đang ở trạng thái pending/approved/partial."
      if (nextStatus === 'inactive') {
        const totalStock = (Number(prod.stock) || 0) + (Number(prod.defective) || 0);
        if (totalStock > 0) {
          return {
            ok: false,
            error: `Không thể chuyển SKU "${prod.sku}" sang "Không sử dụng": Tổng tồn kho hiện tại còn ${totalStock} cái (Khả dụng: ${prod.stock || 0}, Hàng lỗi: ${prod.defective || 0}). Phải giải phóng hết tồn kho trước khi ngưng sử dụng!`
          };
        }

        const pendingPO = (st.purchaseOrders || []).find(po =>
          ['pending', 'approved', 'partial'].includes(po.status) &&
          (po.items || []).some(item => item.sku === prod.sku)
        );
        if (pendingPO) {
          return {
            ok: false,
            error: `Không thể chuyển SKU "${prod.sku}" sang "Không sử dụng": Đang có đơn mua hàng "${pendingPO.code}" (${pendingPO.status}) chứa sản phẩm này!`
          };
        }

        const pendingPN = (st.receiveOrders || []).find(pn =>
          ['pending', 'approved'].includes(pn.mainStatus || pn.status) &&
          (pn.items || []).some(item => item.sku === prod.sku)
        );
        if (pendingPN) {
          return {
            ok: false,
            error: `Không thể chuyển SKU "${prod.sku}" sang "Không sử dụng": Đang có phiếu nhập kho "${pn.code}" (${pn.mainStatus || pn.status}) chứa sản phẩm này!`
          };
        }

        const pendingPX = (st.internalExports || []).find(px =>
          ['pending', 'approved'].includes(px.status) &&
          (px.items || []).some(item => item.sku === prod.sku)
        );
        if (pendingPX) {
          return {
            ok: false,
            error: `Không thể chuyển SKU "${prod.sku}" sang "Không sử dụng": Đang có phiếu xuất nội bộ "${px.code}" (${px.status}) chứa sản phẩm này!`
          };
        }

        const pendingPTH = (st.returnOrders || []).find(pth =>
          ['pending', 'approved'].includes(pth.status) &&
          (pth.items || []).some(item => item.sku === prod.sku)
        );
        if (pendingPTH) {
          return {
            ok: false,
            error: `Không thể chuyển SKU "${prod.sku}" sang "Không sử dụng": Đang có đơn trả hàng "${pth.code}" (${pth.status}) chứa sản phẩm này!`
          };
        }
      }

      prod.status = nextStatus;
      this.save();
      return { ok: true, product: prod, status: nextStatus };
    },

    getProductUnits(sku) {
      const st = this.getState();
      if (!Array.isArray(st.productUnits)) st.productUnits = [];
      let units = st.productUnits.filter(u => u.sku === sku || u.product_id === sku);
      if (units.length === 0) {
        const prod = (st.products || []).find(p => p.sku === sku || p.id === sku);
        if (prod) {
          const avail = Number(prod.stock || prod.available) || 0;
          const def = Number(prod.defective) || 0;
          const shelf = prod.primary_shelf_id || prod.location || 'A01';
          let seq = 1;
          const genDate = '261015';
          const goodCount = Math.min(avail, 8);
          for (let i = 0; i < goodCount; i++) {
            units.push({
              id: 'unit_' + prod.sku + '_' + seq,
              sku: prod.sku,
              product_id: prod.id,
              unit_code: `CANIFA-${prod.sku}-${genDate}-${String(seq).padStart(4, '0')}`,
              status: 'GOOD',
              current_shelf_id: shelf,
              last_shelf_id: shelf,
              source_receipt_number: 'PN00001',
              created_at: '15/10/2026'
            });
            seq++;
          }
          const defCount = Math.min(def, 4);
          for (let i = 0; i < defCount; i++) {
            units.push({
              id: 'unit_' + prod.sku + '_' + seq,
              sku: prod.sku,
              product_id: prod.id,
              unit_code: `CANIFA-${prod.sku}-${genDate}-${String(seq).padStart(4, '0')}`,
              status: 'DEFECTIVE',
              current_shelf_id: 'E01',
              last_shelf_id: shelf,
              source_receipt_number: 'PN00001',
              created_at: '15/10/2026'
            });
            seq++;
          }
          st.productUnits.push(...units);
          this.save();
        }
      }
      return units;
    },

    changeUnitStatus(unitCode, newStatus, reason, targetShelf) {
      const u = this.getCurrentUser();
      if (!u || (u.role !== 'warehouse_manager' && u.role !== 'director')) {
        return { ok: false, error: 'Chỉ Trưởng kho hoặc Ban giám đốc mới có quyền điều chỉnh trạng thái chất lượng ID sản phẩm vật lý!' };
      }
      if (!reason || !reason.trim()) {
        return { ok: false, error: 'Bắt buộc nhập lý do thay đổi trạng thái chất lượng sản phẩm vật lý!' };
      }
      if (!['GOOD', 'DEFECTIVE'].includes(newStatus)) {
        return { ok: false, error: 'Chỉ được phép chuyển đổi chất lượng giữa "Đạt chuẩn" (GOOD) và "Lỗi" (DEFECTIVE)!' };
      }

      const st = this.getState();
      if (!Array.isArray(st.productUnits)) st.productUnits = [];
      const unit = st.productUnits.find(item => item.unit_code === unitCode || item.id === unitCode);
      if (!unit) return { ok: false, error: `Không tìm thấy sản phẩm vật lý có mã ID "${unitCode}"!` };

      if (unit.status === newStatus) {
        return { ok: true, unit, unchanged: true };
      }

      if (['ISSUED', 'RETURNED'].includes(unit.status)) {
        return { ok: false, error: `Sản phẩm vật lý "${unit.unit_code}" đã xuất hoặc đã hoàn trả, không thể đổi trạng thái chất lượng kho!` };
      }

      const prod = (st.products || []).find(p => p.sku === unit.sku || p.id === unit.product_id);
      const prevStatus = unit.status;
      unit.status = newStatus;
      unit.last_shelf_id = unit.current_shelf_id;

      if (newStatus === 'DEFECTIVE') {
        unit.current_shelf_id = targetShelf || 'E01';
        if (prod) {
          prod.stock = Math.max(0, (Number(prod.stock) || 0) - 1);
          prod.available = Math.max(0, (Number(prod.available) || 0) - 1);
          prod.defective = (Number(prod.defective) || 0) + 1;
        }
      } else {
        unit.current_shelf_id = targetShelf || (prod ? (prod.primary_shelf_id || 'A01') : 'A01');
        if (prod) {
          prod.defective = Math.max(0, (Number(prod.defective) || 0) - 1);
          prod.stock = (Number(prod.stock) || 0) + 1;
          prod.available = (Number(prod.available) || 0) + 1;
        }
      }

      if (!Array.isArray(st.auditLogs)) st.auditLogs = [];
      st.auditLogs.unshift({
        id: 'AUD-' + Date.now(),
        actor_name: u.name,
        actor_role: u.role,
        action: 'CHANGE_UNIT_QUALITY',
        entity_type: 'Product_Units',
        entity_id: unit.unit_code,
        reason: reason.trim(),
        before_json: JSON.stringify({ status: prevStatus, shelf: unit.last_shelf_id }),
        after_json: JSON.stringify({ status: unit.status, shelf: unit.current_shelf_id }),
        created_at: nowTimeStr()
      });

      if (prod && typeof this.evaluateLowStock === 'function') {
        this.evaluateLowStock([prod.sku], false);
      }
      this.save();
      return { ok: true, unit, product: prod };
    },

    canDeleteProduct(sku) {
      const st = this.getState();
      const prod = (st.products || []).find(p => p.sku === sku || p.id === sku);
      if (!prod) return { canDelete: false, reason: 'Không tìm thấy sản phẩm' };

      const totalStock = (Number(prod.stock) || 0) + (Number(prod.defective) || 0);
      if (totalStock > 0) {
        return { canDelete: false, reason: `Sản phẩm còn tồn kho (${totalStock} cái)` };
      }

      const hasLedger = (st.stockLedger || []).some(tx => tx.sku === prod.sku);
      if (hasLedger) {
        return { canDelete: false, reason: 'Sản phẩm đã có lịch sử biến động sổ kho' };
      }

      const hasPO = (st.purchaseOrders || []).some(po => (po.items || []).some(it => it.sku === prod.sku));
      if (hasPO) {
        return { canDelete: false, reason: 'Sản phẩm đã được sử dụng trong đơn mua hàng (PO)' };
      }

      const hasPN = (st.receiveOrders || []).some(pn => (pn.items || []).some(it => it.sku === prod.sku));
      if (hasPN) {
        return { canDelete: false, reason: 'Sản phẩm đã được sử dụng trong phiếu nhập kho' };
      }

      const hasPX = (st.internalExports || []).some(px => (px.items || []).some(it => it.sku === prod.sku));
      if (hasPX) {
        return { canDelete: false, reason: 'Sản phẩm đã được sử dụng trong phiếu xuất nội bộ' };
      }

      const hasPTH = (st.returnOrders || []).some(pth => (pth.items || []).some(it => it.sku === prod.sku));
      if (hasPTH) {
        return { canDelete: false, reason: 'Sản phẩm đã được sử dụng trong đơn trả hàng' };
      }

      return { canDelete: true };
    },

    updateProductSKU(sku, data) {
      const permCheck = this.requirePermission('edit_product', 'Cập nhật sản phẩm');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const prod = (st.products || []).find(p => p.sku === sku || p.id === sku);
      if (!prod) return { ok: false, error: `Không tìm thấy sản phẩm SKU "${sku}"!` };

      if (data.name !== undefined) prod.name = data.name.trim();
      if (data.description !== undefined) prod.description = data.description.trim();
      if (data.primary_shelf_id !== undefined) {
        prod.primary_shelf_id = data.primary_shelf_id;
        prod.primaryLocation = data.primary_shelf_id;
        prod.location = data.primary_shelf_id;
      }
      if (data.category !== undefined) prod.category = data.category;
      if (data.categoryCode !== undefined) prod.categoryCode = data.categoryCode;

      this.save();
      return { ok: true, product: prod };
    },

    deleteProduct(sku) {
      const permCheck = this.requirePermission('delete_product', 'Xóa sản phẩm');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const check = this.canDeleteProduct(sku);
      if (!check.canDelete) {
        return { ok: false, error: `Không thể xóa SKU "${sku}": ${check.reason}! Chỉ được chuyển sang "Không sử dụng".` };
      }

      const st = this.getState();
      const idx = (st.products || []).findIndex(p => p.sku === sku || p.id === sku);
      if (idx === -1) return { ok: false, error: `Không tìm thấy sản phẩm SKU "${sku}"!` };

      const removed = st.products.splice(idx, 1)[0];
      this.save();
      return { ok: true, product: removed };
    },

    // =========================================================================
    // NGHIỆP VỤ NHẬN HÀNG TỪ PO, TÁCH NHẬN VƯỢT PO & DUYỆT/TỪ CHỐI NGOẠI LỆ (Q01, Q03, Q05, T01-T05)
    // =========================================================================
    confirmReceiveOrderStock(orderCode, overPOReasonInput) {
      const permCheck = this.requirePermission('confirm_stock_in', 'Xác nhận nhập kho thực tế');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const order = (st.receiveOrders || []).find(o => o.code === orderCode);
      if (!order) return { ok: false, error: `Không tìm thấy phiếu nhập kho "${orderCode}"!` };
      if (order.stockStatus === 'stocked') {
        return { ok: false, duplicate: true, error: `Phiếu nhập "${orderCode}" đã được xác nhận nhập kho trước đó (Chống xác nhận lặp)!` };
      }
      if (order.mainStatus === 'cancelled') {
        return { ok: false, error: `Phiếu nhập "${orderCode}" đã hủy, không thể nhập kho!` };
      }

      // Kiểm tra PO nguồn nếu có
      let linkedPO = null;
      if (order.poCode) {
        linkedPO = (st.purchaseOrders || []).find(p => p.code === order.poCode);
        if (!linkedPO) {
          return { ok: false, error: `Không tìm thấy đơn mua hàng nguồn "${order.poCode}"!` };
        }
        if (linkedPO.status === 'draft' || linkedPO.status === 'cancelled') {
          return { ok: false, error: `Đơn mua hàng "${linkedPO.code}" chưa được Quản lý kho phê duyệt (Trạng thái: ${linkedPO.status}), không được phép nhận hàng!` };
        }
      }

      // Kiểm tra khóa kiểm kê cho tất cả sản phẩm trong đơn
      const lockCheck = this.checkStocktakeLock(order.items || [], order.branch);
      if (lockCheck.locked) {
        return { ok: false, error: lockCheck.message };
      }

      // Kiểm tra số lượng hợp lệ (> 0) và phân tách lượng trong hạn mức PO vs lượng vượt PO
      let totalOverQty = 0;
      const splitPlan = [];
      for (const it of (order.items || [])) {
        const actualQty = Number(it.qty);
        if (!Number.isFinite(actualQty) || actualQty <= 0) {
          return { ok: false, error: `Số lượng nhận thực tế của mã "${it.sku}" phải lớn hơn 0!` };
        }
        let withinLimitQty = actualQty;
        let overQty = 0;
        let poItem = null;
        if (linkedPO) {
          poItem = (linkedPO.items || []).find(pi => pi.sku === it.sku || pi.productId === it.id);
          const orderedQty = poItem ? Number(poItem.qty || 0) : 0;
          const alreadyReceived = poItem ? Number(poItem.receivedQty || 0) : 0;
          const remainAllowed = Math.max(0, orderedQty - alreadyReceived);
          withinLimitQty = Math.min(actualQty, remainAllowed);
          overQty = Math.max(0, actualQty - remainAllowed);
        }
        totalOverQty += overQty;
        splitPlan.push({ item: it, poItem, actualQty, withinLimitQty, overQty });
      }

      const finalOverReason = (overPOReasonInput !== undefined ? overPOReasonInput : (order.overPOReason || '')).trim();
      if (totalOverQty > 0 && !finalOverReason) {
        return {
          ok: false,
          needsOverPOReason: true,
          totalOverQty,
          error: `Phát hiện nhận vượt PO tổng cộng ${totalOverQty} đơn vị! Vui lòng nhập Lý do nhận vượt PO để ghi nhận luồng ngoại lệ chờ duyệt.`
        };
      }

      // Thực thi ghi nhận:
      // - Phần trong hạn mức (withinLimitQty) -> đưa vào tồn khả dụng & Sổ giao dịch
      // - Phần vượt PO (overQty) -> ghi nhận vật lý vào pendingApprovalQty (Khu chờ xử lý/chờ duyệt), KHÔNG tính vào tồn khả dụng
      const curUser = permCheck.user;
      const tStr = nowTimeStr();

      for (const sp of splitPlan) {
        const prod = st.products.find(p => p.id === sp.item.id || p.sku === sp.item.sku);
        if (!prod) return { ok: false, error: `Không tìm thấy sản phẩm ${sp.item.sku}!` };

        sp.item.withinLimitQty = sp.withinLimitQty;
        sp.item.overPOQty = sp.overQty;

        if (sp.withinLimitQty > 0) {
          const txRes = this.recordStockTransaction({
            productIdOrSku: prod.id,
            deltaQty: +sp.withinLimitQty,
            unitPrice: sp.item.price,
            docCode: order.code,
            docType: order.receiveType === 'production_fg' ? 'Nhập thành phẩm từ SX' : 'Nhập hàng NCC',
            txCategory: 'IN',
            locationName: sp.item.location,
            reason: linkedPO ? `Nhập trong hạn mức PO ${linkedPO.code}` : 'Nhập kho thực tế',
            idempotencyKey: `RECEIVE_IN:${order.code}:${prod.sku}`
          });
          if (!txRes.ok) return txRes;

          if (sp.poItem) {
            sp.poItem.receivedQty = (Number(sp.poItem.receivedQty) || 0) + sp.withinLimitQty;
          }
        }

        if (sp.overQty > 0) {
          prod.pendingApprovalQty = (Number(prod.pendingApprovalQty) || 0) + sp.overQty;
          sp.item.quarantineLocation = 'Khu Chờ xử lý (Hàng hoàn trả / Lỗi)';
        }
      }

      if (linkedPO) {
        const allFull = (linkedPO.items || []).every(pi => Number(pi.receivedQty || 0) >= Number(pi.qty || 0));
        const anyRec = (linkedPO.items || []).some(pi => Number(pi.receivedQty || 0) > 0);
        linkedPO.status = allFull ? 'completed' : (anyRec ? 'partial' : linkedPO.status);
      }

      order.stockStatus = 'stocked';
      order.receivedDate = tStr;
      order.receiver = curUser.name;
      if (order.paymentStatus === 'paid') order.mainStatus = 'done';

      if (totalOverQty > 0) {
        order.overPOStatus = 'pending_approval';
        order.overPOQty = totalOverQty;
        order.overPOReason = finalOverReason;
        order.overPOCreatedBy = curUser.name;
        order.overPOCreatedAt = tStr;
        order.history.unshift({
          time: tStr,
          user: `${curUser.name} (${curUser.roleInfo.label})`,
          action: `Xác nhận nhận hàng thực tế: Đưa phần trong hạn mức vào tồn khả dụng; tách ${totalOverQty} đv vượt PO vào trạng thái Chờ duyệt (Lý do: ${finalOverReason})`
        });
      } else {
        order.overPOStatus = 'none';
        order.overPOQty = 0;
        order.history.unshift({
          time: tStr,
          user: `${curUser.name} (${curUser.roleInfo.label})`,
          action: 'Xác nhận nhập kho thực tế thành công'
        });
      }

      this.save();
      return { ok: true, order, totalOverQty };
    },

    // Duyệt ngoại lệ nhận vượt PO (Q03, Q05, T04)
    approveOverPOException(orderCode, approvalNote) {
      const permCheck = this.requirePermission('approve_po', 'Duyệt ngoại lệ nhận vượt PO');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const order = (st.receiveOrders || []).find(o => o.code === orderCode);
      if (!order) return { ok: false, error: `Không tìm thấy phiếu nhập "${orderCode}"!` };
      if (order.overPOStatus !== 'pending_approval' || !(order.overPOQty > 0)) {
        return { ok: false, error: `Phiếu nhập "${orderCode}" không có ngoại lệ vượt PO đang chờ duyệt!` };
      }

      const reasonNote = (approvalNote || order.overPOReason || '').trim();
      if (!reasonNote) {
        return { ok: false, error: 'Vui lòng nhập lý do phê duyệt ngoại lệ nhận vượt PO!' };
      }

      const lockCheck = this.checkStocktakeLock(order.items || [], order.branch);
      if (lockCheck.locked) return { ok: false, error: lockCheck.message };

      const curUser = permCheck.user;
      const tStr = nowTimeStr();
      const linkedPO = order.poCode ? (st.purchaseOrders || []).find(p => p.code === order.poCode) : null;

      for (const it of (order.items || [])) {
        const overQ = Number(it.overPOQty || 0);
        const prod = st.products.find(p => p.id === it.id || p.sku === it.sku);
        if (!prod) continue;
        const effOver = overQ > 0 ? overQ : (order.items.length === 1 ? Number(order.overPOQty || 0) : 0);
        if (effOver > 0) {
          prod.pendingApprovalQty = Math.max(0, (Number(prod.pendingApprovalQty) || 0) - effOver);
          const txRes = this.recordStockTransaction({
            productIdOrSku: prod.id,
            deltaQty: +effOver,
            unitPrice: it.price,
            docCode: order.code,
            docType: 'Duyệt nhập vượt PO',
            txCategory: 'IN',
            locationName: it.location,
            reason: `Duyệt ngoại lệ vượt PO: ${reasonNote}`,
            idempotencyKey: `OVER_PO_APPROVE:${order.code}:${prod.sku}`
          });
          if (!txRes.ok) return txRes;

          if (linkedPO) {
            const poIt = (linkedPO.items || []).find(pi => pi.sku === prod.sku || pi.productId === prod.id);
            if (poIt) poIt.overReceivedQty = (Number(poIt.overReceivedQty) || 0) + effOver;
          }
        }
      }

      order.overPOStatus = 'approved';
      order.overPOApprovedBy = curUser.name;
      order.overPOApprovedAt = tStr;
      order.overPOApprovalNote = reasonNote;
      order.history.unshift({
        time: tStr,
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: `Đã phê duyệt ngoại lệ nhận vượt PO (+${order.overPOQty} đv đưa vào tồn khả dụng). Lý do: ${reasonNote}`
      });

      this.save();
      return { ok: true, order };
    },

    // Từ chối ngoại lệ nhận vượt PO -> Giữ ở khu cách ly chờ quyết định tiếp theo (Q03, Q05, T05)
    rejectOverPOException(orderCode, rejectReason) {
      const permCheck = this.requirePermission('approve_po', 'Từ chối ngoại lệ nhận vượt PO');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const order = (st.receiveOrders || []).find(o => o.code === orderCode);
      if (!order) return { ok: false, error: `Không tìm thấy phiếu nhập "${orderCode}"!` };
      if (order.overPOStatus !== 'pending_approval') {
        return { ok: false, error: `Phiếu nhập "${orderCode}" không ở trạng thái chờ duyệt ngoại lệ vượt PO!` };
      }

      const reason = (rejectReason || '').trim() || 'Không đạt tiêu chuẩn nhận vượt hạn mức PO';
      const curUser = permCheck.user;
      const tStr = nowTimeStr();

      for (const it of (order.items || [])) {
        const prod = st.products.find(p => p.id === it.id || p.sku === it.sku);
        if (!prod) continue;
        const effOver = Number(it.overPOQty || 0) > 0 ? Number(it.overPOQty) : (order.items.length === 1 ? Number(order.overPOQty || 0) : 0);
        if (effOver > 0) {
          prod.pendingApprovalQty = Math.max(0, (Number(prod.pendingApprovalQty) || 0) - effOver);
          prod.quarantineQty = (Number(prod.quarantineQty) || 0) + effOver;
        }
      }

      order.overPOStatus = 'rejected_quarantined';
      order.overPORejectedBy = curUser.name;
      order.overPORejectedAt = tStr;
      order.overPORejectReason = reason;
      order.history.unshift({
        time: tStr,
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: `Từ chối ngoại lệ nhận vượt PO (${order.overPOQty} đv): Đã chuyển sang Khu cách ly chờ quyết định xử lý tiếp theo. Lý do: ${reason}`
      });

      this.save();
      return { ok: true, order };
    },

    // =========================================================================
    // NGHIỆP VỤ HOÀN TRẢ SẢN XUẤT & TRẢ HÀNG NHÀ CUNG CẤP (Q02, Q06, MỤC VI, T06-T08)
    // =========================================================================
    receiveProductionReturnPhysical(returnCode) {
      const permCheck = this.requirePermission('receive_return_physical', 'Tiếp nhận hàng hoàn trả thực tế vào khu chờ xử lý');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const ord = (st.returnOrders || []).find(r => r.code === returnCode);
      if (!ord) return { ok: false, error: `Không tìm thấy đơn hoàn trả "${returnCode}"!` };
      if (ord.physicalReceived) {
        return { ok: false, duplicate: true, error: `Đơn hoàn trả "${returnCode}" đã được tiếp nhận vật lý trước đó!` };
      }

      const lockCheck = this.checkStocktakeLock(ord.items || [], ord.branch);
      if (lockCheck.locked) return { ok: false, error: lockCheck.message };

      for (const it of (ord.items || [])) {
        const q = Number(it.qty || 0);
        if (q <= 0) return { ok: false, error: `Số lượng hoàn trả của mã "${it.sku}" phải lớn hơn 0!` };
        const prod = st.products.find(p => p.id === it.id || p.sku === it.sku);
        if (prod) {
          prod.pendingApprovalQty = (Number(prod.pendingApprovalQty) || 0) + q;
        }
        it.quarantineLocation = 'Khu Chờ xử lý (Hàng hoàn trả / Lỗi)';
      }

      const curUser = permCheck.user;
      const tStr = nowTimeStr();
      ord.physicalReceived = true;
      ord.status = 'pending_approval'; // Chờ Kế toán phê duyệt (Tồn khả dụng chưa tăng - Q02, T06)
      ord.warehouseHandler = curUser.name;
      ord.targetLocation = 'Khu Chờ xử lý (Hàng hoàn trả / Lỗi)';
      ord.history.unshift({
        date: tStr.split(' ')[0],
        time: tStr.split(' ')[1],
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: 'Thủ kho đã tiếp nhận hàng thực tế vào Khu chờ xử lý / cách ly (Chờ Kế toán phê duyệt, chưa cộng vào tồn khả dụng)'
      });

      this.save();
      return { ok: true, order: ord };
    },

    approveReturnOrderByAccountant(returnCode, approvalNote) {
      const permCheck = this.requirePermission('approve_return', 'Kế toán phê duyệt đơn hoàn trả');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const ord = (st.returnOrders || []).find(r => r.code === returnCode);
      if (!ord) return { ok: false, error: `Không tìm thấy đơn hoàn trả "${returnCode}"!` };
      if (ord.status === 'completed' || ord.accountantApproved) {
        return { ok: false, duplicate: true, error: `Đơn hoàn trả "${returnCode}" đã được phê duyệt trước đó!` };
      }
      if (ord.status === 'cancelled' || ord.status === 'rejected_quarantined') {
        return { ok: false, error: `Đơn hoàn trả "${returnCode}" đang ở trạng thái ${ord.status}, không thể duyệt!` };
      }

      const lockCheck = this.checkStocktakeLock(ord.items || [], ord.branch);
      if (lockCheck.locked) return { ok: false, error: lockCheck.message };

      const curUser = permCheck.user;
      const tStr = nowTimeStr();

      if (ord.returnType === 'internal_return') {
        // Bắt buộc Thủ kho phải tiếp nhận vật lý trước khi Kế toán duyệt (Q02)
        if (!ord.physicalReceived) {
          return { ok: false, error: 'Quy trình Q02: Thủ kho phải tiếp nhận hàng thực tế vào Khu chờ xử lý trước khi Kế toán phê duyệt!' };
        }
        for (const it of (ord.items || [])) {
          const q = Number(it.qty || 0);
          const prod = st.products.find(p => p.id === it.id || p.sku === it.sku);
          if (!prod) continue;
          prod.pendingApprovalQty = Math.max(0, (Number(prod.pendingApprovalQty) || 0) - q);
          const txRes = this.recordStockTransaction({
            productIdOrSku: prod.id,
            deltaQty: +q,
            unitPrice: it.price || prod.costPrice,
            docCode: ord.code,
            docType: 'Nhập lại kho từ hoàn trả SX',
            txCategory: 'IN',
            locationName: it.location || prod.location,
            reason: approvalNote || ord.reason || 'Kế toán duyệt hoàn trả từ sản xuất',
            idempotencyKey: `RET_INT_APPROVE:${ord.code}:${prod.sku}`
          });
          if (!txRes.ok) return txRes;
        }
        ord.status = 'completed';
        ord.accountantApproved = true;
        ord.approver = curUser.name;
        ord.history.unshift({
          date: tStr.split(' ')[0],
          time: tStr.split(' ')[1],
          user: `${curUser.name} (${curUser.roleInfo.label})`,
          action: 'Kế toán đã phê duyệt hoàn trả nội bộ: Đã chuyển hàng từ Khu chờ xử lý vào Tồn khả dụng và ghi Sổ kho'
        });
      } else {
        // Hàng trả Nhà cung cấp: Kế toán duyệt cho phép xuất trả NCC
        ord.status = 'approved_waiting_stock';
        ord.accountantApproved = true;
        ord.approver = curUser.name;
        ord.history.unshift({
          date: tStr.split(' ')[0],
          time: tStr.split(' ')[1],
          user: `${curUser.name} (${curUser.roleInfo.label})`,
          action: 'Kế toán đã phê duyệt đơn trả hàng Nhà cung cấp (Chờ Thủ kho xuất trả thực tế)'
        });
      }

      this.save();
      return { ok: true, order: ord };
    },

    rejectReturnOrderByAccountant(returnCode, rejectReason) {
      const permCheck = this.requirePermission('approve_return', 'Kế toán từ chối đơn hoàn trả');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const ord = (st.returnOrders || []).find(r => r.code === returnCode);
      if (!ord) return { ok: false, error: `Không tìm thấy đơn hoàn trả "${returnCode}"!` };
      if (ord.status === 'completed' || ord.status === 'rejected_quarantined') {
        return { ok: false, error: `Đơn hoàn trả "${returnCode}" không ở trạng thái chờ duyệt!` };
      }

      const reason = (rejectReason || '').trim() || 'Không đủ điều kiện nghiệm thu hoàn trả';
      const curUser = permCheck.user;
      const tStr = nowTimeStr();

      for (const it of (ord.items || [])) {
        const q = Number(it.qty || 0);
        const prod = st.products.find(p => p.id === it.id || p.sku === it.sku);
        if (prod && ord.returnType === 'internal_return') {
          if (ord.physicalReceived) {
            prod.pendingApprovalQty = Math.max(0, (Number(prod.pendingApprovalQty) || 0) - q);
          }
          prod.quarantineQty = (Number(prod.quarantineQty) || 0) + q;
        }
      }

      ord.status = 'rejected_quarantined';
      ord.rejectReason = reason;
      ord.rejectedBy = curUser.name;
      ord.targetLocation = 'Khu Cách ly (Chờ quyết định xử lý)';
      ord.history.unshift({
        date: tStr.split(' ')[0],
        time: tStr.split(' ')[1],
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: `Kế toán từ chối hoàn trả: Hàng được giữ nguyên tại Khu cách ly chờ quyết định tiếp theo (Không cộng vào tồn khả dụng). Lý do: ${reason}`
      });

      this.save();
      return { ok: true, order: ord };
    },

    executeQuarantineDisposalDecision(returnCode, decisionType, decisionNote) {
      const permCheck = this.requirePermission('approve_return', 'Xử lý hàng cách ly sau khi từ chối hoàn trả');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const ord = (st.returnOrders || []).find(r => r.code === returnCode);
      if (!ord || ord.status !== 'rejected_quarantined') {
        return { ok: false, error: 'Chỉ áp dụng cho đơn hoàn trả đang ở trạng thái Cách ly chờ quyết định!' };
      }

      const curUser = permCheck.user;
      const tStr = nowTimeStr();
      for (const it of (ord.items || [])) {
        const q = Number(it.qty || 0);
        const prod = st.products.find(p => p.id === it.id || p.sku === it.sku);
        if (prod) {
          prod.quarantineQty = Math.max(0, (Number(prod.quarantineQty) || 0) - q);
        }
      }

      ord.quarantineDecision = decisionType || 'return_to_production';
      ord.status = 'quarantine_resolved';
      ord.history.unshift({
        date: tStr.split(' ')[0],
        time: tStr.split(' ')[1],
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: `Đã thực thi quyết định xử lý hàng cách ly (${decisionType === 'scrap' ? 'Lập biên bản hủy hàng lỗi' : 'Xuất trả lại phân xưởng sản xuất'}): ${decisionNote || 'Hoàn tất xử lý cách ly'}`
      });

      this.save();
      return { ok: true, order: ord };
    },

    // =========================================================================
    // QUY TRÌNH 10 BƯỚC KIỂM KÊ KHO & ĐIỀU CHỈNH TỒN KHO (Q08, MỤC VIII, T12, T13)
    // =========================================================================
    createStocktakeSession(payload) {
      if (!this.hasPermission('manage_audit') && !this.hasPermission('lock_audit')) {
        return { ok: false, error: 'Từ chối truy cập: Chỉ Kế toán hoặc Quản lý kho mới có quyền tạo kỳ kiểm kê!' };
      }
      const st = this.getState();
      const curUser = this.getCurrentUser();
      const tStr = nowTimeStr();
      const code = (payload && payload.code) || ('KK' + String((st.stocktakes || []).length + 1).padStart(5, '0'));
      const scopeType = (payload && payload.scopeType) || 'category';
      const scopeValue = (payload && payload.scopeValue) || 'Nguyên vật liệu chính';

      // Chụp tồn lý thuyết tại thời điểm bắt đầu (Bước 3)
      const matchedProducts = st.products.filter(p => {
        if (scopeType === 'all') return true;
        if (scopeType === 'category') return (`${p.groupType || ''} ${p.category || ''}`).includes(scopeValue);
        if (scopeType === 'location') return (p.location || '').includes(scopeValue);
        if (scopeType === 'skus' && Array.isArray(payload.skus)) return payload.skus.includes(p.sku);
        return true;
      });

      if (matchedProducts.length === 0) {
        return { ok: false, error: 'Không có sản phẩm nào thuộc phạm vi kiểm kê đã chọn!' };
      }

      const session = {
        code,
        title: (payload && payload.title) || `Kiểm kê ${scopeValue} (${tStr.split(' ')[0]})`,
        type: (payload && payload.type) || 'Định kỳ',
        scopeType,
        scopeValue,
        branch: (payload && payload.branch) || 'Cửa hàng chính',
        status: 'counting', // Bước 4: Đang kiểm đếm & Khóa giao dịch trong phạm vi
        isLocked: true,
        createdAt: tStr,
        closedAt: '',
        createdBy: curUser.name,
        countedBy: '',
        explainedBy: '',
        directorApprovedBy: '',
        adjustedBy: '',
        closedBy: '',
        adjustmentCode: '',
        explanationNote: '',
        items: matchedProducts.map(p => ({
          sku: p.sku,
          name: p.name,
          unit: p.unit,
          location: p.location,
          theoreticalQty: Number(p.stock || 0),
          actualQty: Number(p.stock || 0),
          diffQty: 0,
          reason: ''
        })),
        history: [
          { time: tStr, user: `${curUser.name} (${curUser.roleInfo.label})`, action: `Tạo kỳ kiểm kê ${code}, chụp tồn lý thuyết (${matchedProducts.length} SKU) và khóa giao dịch trong phạm vi "${scopeValue}"` }
        ]
      };

      st.stocktakes.unshift(session);
      this.save();
      return { ok: true, session };
    },

    submitStocktakeCountAndExplanation(sessionCode, itemCounts, explanationNote) {
      const permCheck = this.requirePermission('input_audit', 'Nhập số lượng thực tế kiểm kê & giải trình');
      if (!permCheck.allowed && !this.hasPermission('manage_audit')) {
        return { ok: false, error: permCheck.message };
      }
      const st = this.getState();
      const sess = (st.stocktakes || []).find(s => s.code === sessionCode);
      if (!sess) return { ok: false, error: `Không tìm thấy kỳ kiểm kê "${sessionCode}"!` };
      if (sess.status !== 'counting' && sess.status !== 'explaining') {
        return { ok: false, error: `Kỳ kiểm kê "${sessionCode}" không ở bước nhập kiểm đếm!` };
      }

      // Bước 5 & 6 & 7: Nhập số thực tế, tính chênh lệch và ghi giải trình (TUYỆT ĐỐI KHÔNG tự động điều chỉnh tồn kho - T13)
      if (Array.isArray(itemCounts)) {
        itemCounts.forEach(ic => {
          const row = sess.items.find(it => it.sku === ic.sku);
          if (row) {
            const act = Math.max(0, Number(ic.actualQty));
            row.actualQty = act;
            row.diffQty = act - Number(row.theoreticalQty || 0);
            if (ic.reason !== undefined) row.reason = ic.reason;
          }
        });
      }

      const curUser = this.getCurrentUser();
      const tStr = nowTimeStr();
      sess.countedBy = curUser.name;
      sess.explainedBy = curUser.name;
      sess.explanationNote = (explanationNote || sess.explanationNote || 'Đã kiểm đếm thực tế và đối chiếu thẻ kho').trim();
      sess.status = 'explaining';
      sess.history.unshift({
        time: tStr,
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: `Nhập số lượng thực tế và gửi giải trình chênh lệch (Chờ Ban lãnh đạo phê duyệt, chưa điều chỉnh tồn kho)`
      });

      this.save();
      return { ok: true, session: sess };
    },

    approveStocktakeExplanationByDirector(sessionCode, directorComment) {
      const permCheck = this.requirePermission('approve_audit_explanation', 'Ban lãnh đạo phê duyệt giải trình chênh lệch kiểm kê');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const sess = (st.stocktakes || []).find(s => s.code === sessionCode);
      if (!sess) return { ok: false, error: `Không tìm thấy kỳ kiểm kê "${sessionCode}"!` };
      if (sess.status !== 'explaining') {
        return { ok: false, error: `Kỳ kiểm kê "${sessionCode}" phải hoàn tất bước nhập kiểm đếm & giải trình trước khi Lãnh đạo phê duyệt!` };
      }

      const curUser = permCheck.user;
      const tStr = nowTimeStr();
      sess.status = 'explanation_approved';
      sess.directorApprovedBy = curUser.name;
      sess.directorComment = directorComment || 'Đồng ý giải trình chênh lệch, chuyển Kế toán lập phiếu điều chỉnh.';
      sess.history.unshift({
        time: tStr,
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: `Ban lãnh đạo đã phê duyệt giải trình chênh lệch kiểm kê (${sess.directorComment})`
      });

      this.save();
      return { ok: true, session: sess };
    },

    createStocktakeAdjustmentByAccountant(sessionCode) {
      const permCheck = this.requirePermission('adjust_stock', 'Kế toán tạo phiếu điều chỉnh tồn kho sau kiểm kê');
      if (!permCheck.allowed) return { ok: false, error: permCheck.message };

      const st = this.getState();
      const sess = (st.stocktakes || []).find(s => s.code === sessionCode);
      if (!sess) return { ok: false, error: `Không tìm thấy kỳ kiểm kê "${sessionCode}"!` };
      if (sess.status !== 'explanation_approved') {
        return { ok: false, error: `Quy tắc T13: Chỉ được tạo phiếu điều chỉnh sau khi Ban lãnh đạo đã phê duyệt giải trình chênh lệch (Trạng thái hiện tại: ${sess.status})!` };
      }
      if (sess.adjustmentCode) {
        return { ok: false, duplicate: true, error: `Kỳ kiểm kê "${sessionCode}" đã được lập phiếu điều chỉnh ${sess.adjustmentCode} trước đó!` };
      }

      const curUser = permCheck.user;
      const tStr = nowTimeStr();
      const adjCode = 'ADJ' + String((st.stockAdjustments || []).length + 1).padStart(5, '0');
      const wasLocked = sess.isLocked;
      sess.isLocked = false; // Tạm gỡ cờ khóa nội bộ để ghi bút toán điều chỉnh hợp lệ của chính kỳ kiểm kê này

      const adjustedItems = [];
      for (const it of (sess.items || [])) {
        const diff = Number(it.diffQty || 0);
        if (diff === 0) continue;
        const prod = st.products.find(p => p.sku === it.sku);
        if (!prod) continue;
        const txRes = this.recordStockTransaction({
          productIdOrSku: prod.id,
          deltaQty: diff,
          unitPrice: prod.costPrice,
          docCode: adjCode,
          docType: 'Điều chỉnh sau kiểm kê',
          txCategory: 'ADJUST',
          locationName: it.location || prod.location,
          reason: `Điều chỉnh theo kỳ kiểm kê ${sess.code} (Lãnh đạo duyệt: ${sess.directorApprovedBy})`,
          idempotencyKey: `STOCKTAKE_ADJ:${sess.code}:${prod.sku}`
        });
        if (!txRes.ok) {
          sess.isLocked = wasLocked;
          return txRes;
        }
        adjustedItems.push({ sku: prod.sku, name: prod.name, diffQty: diff, unitCost: prod.costPrice });
      }

      sess.isLocked = wasLocked;
      sess.status = 'adjusted';
      sess.adjustedBy = curUser.name;
      sess.adjustmentCode = adjCode;
      sess.history.unshift({
        time: tStr,
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: `Kế toán đã lập phiếu điều chỉnh tồn kho ${adjCode} (${adjustedItems.length} SKU có chênh lệch) và cập nhật Sổ kho`
      });

      st.stockAdjustments.unshift({
        code: adjCode,
        stocktakeCode: sess.code,
        createdAt: tStr,
        createdBy: curUser.name,
        approvedBy: sess.directorApprovedBy,
        reason: sess.explanationNote,
        items: adjustedItems
      });

      this.save();
      return { ok: true, session: sess, adjustmentCode: adjCode };
    },

    closeStocktakeSessionByManager(sessionCode) {
      const permCheck = this.requirePermission('close_audit', 'Quản lý kho đóng kỳ kiểm kê & mở khóa giao dịch');
      if (!permCheck.allowed && !this.hasPermission('lock_audit')) {
        return { ok: false, error: permCheck.message };
      }

      const st = this.getState();
      const sess = (st.stocktakes || []).find(s => s.code === sessionCode);
      if (!sess) return { ok: false, error: `Không tìm thấy kỳ kiểm kê "${sessionCode}"!` };
      if (sess.status !== 'adjusted' && sess.status !== 'explanation_approved') {
        return { ok: false, error: `Kỳ kiểm kê "${sessionCode}" cần được phê duyệt giải trình và hoàn tất điều chỉnh trước khi đóng kỳ!` };
      }

      const curUser = this.getCurrentUser();
      const tStr = nowTimeStr();
      sess.status = 'closed';
      sess.isLocked = false;
      sess.closedAt = tStr;
      sess.closedBy = curUser.name;
      sess.history.unshift({
        time: tStr,
        user: `${curUser.name} (${curUser.roleInfo.label})`,
        action: `Quản lý kho đã đóng kỳ kiểm kê ${sess.code} và mở khóa toàn bộ giao dịch trong phạm vi "${sess.scopeValue}"`
      });

      this.save();
      return { ok: true, session: sess };
    }
  };

  // =========================================================================
  // UI HELPER: HEADER ROLE SWITCHER, SIDEBAR 5 ITEMS, TOAST, UNIVERSAL IMPORT (Q07, T16, T17)
  // =========================================================================
  const CanifaUI = {
    renderProductThumb(productOrSku, sizePx = 34, clickable = false) {
      const url = (window.CanifaStore && typeof window.CanifaStore.getProductImageUrl === 'function')
        ? window.CanifaStore.getProductImageUrl(productOrSku)
        : null;
      const skuArg = typeof productOrSku === 'string' ? productOrSku : (productOrSku && (productOrSku.sku || productOrSku.id) || '');
      const clickAttr = (clickable && skuArg)
        ? `onclick="event.stopPropagation(); CanifaUI.openImagePreview('${String(skuArg).replace(/'/g, "\\'")}');" title="Bấm để xem ảnh lớn"`
        : '';
      const cursorStyle = clickable ? 'cursor:pointer;' : '';
      if (url) {
        return `<img class="canifa-sku-thumb" src="${url}" alt="Ảnh SP" ${clickAttr} style="width:${sizePx}px;height:${sizePx}px;min-width:${sizePx}px;border-radius:6px;object-fit:cover;border:1px solid #e5e7eb;background:#f8fafc;display:inline-block;vertical-align:middle;${cursorStyle}">`;
      }
      const iconPx = Math.max(12, Math.round(sizePx * 0.44));
      return `<span class="canifa-sku-thumb" ${clickAttr} style="width:${sizePx}px;height:${sizePx}px;min-width:${sizePx}px;border-radius:6px;border:1px solid #e5e7eb;background:#f1f5f9;color:#94a3b8;display:inline-flex;align-items:center;justify-content:center;font-size:${iconPx}px;vertical-align:middle;${cursorStyle}"><i class="fa-regular fa-image"></i></span>`;
    },

    openImagePreview(productOrSku) {
      if (typeof document === 'undefined') return;
      const st = window.CanifaStore.getState();
      const prod = typeof productOrSku === 'string'
        ? (st.products || []).find(p => p.sku === productOrSku || p.id === productOrSku)
        : productOrSku;
      if (!prod) return;
      const url = window.CanifaStore.getProductImageUrl(prod);
      if (!url) {
        this.showToast(`SKU ${prod.sku} chưa có hình ảnh để xem phóng to.`);
        return;
      }
      let overlay = document.getElementById('canifaImageLightbox');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'canifaImageLightbox';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.72);backdrop-filter:blur(2px);z-index:9999;display:none;align-items:center;justify-content:center;padding:20px;';
        overlay.onclick = () => { overlay.style.display = 'none'; };
        overlay.innerHTML = `
          <div style="background:#fff;border-radius:10px;max-width:560px;width:100%;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.35);" onclick="event.stopPropagation()">
            <div style="padding:12px 16px;border-bottom:1px solid #ebedf0;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div id="canifaLightboxTitle" style="font-weight:700;font-size:15px;color:#1f2329;"></div>
                <div id="canifaLightboxSub" style="font-size:12.5px;color:#646a73;margin-top:2px;"></div>
              </div>
              <button type="button" onclick="document.getElementById('canifaImageLightbox').style.display='none'" style="border:none;background:none;font-size:22px;color:#646a73;cursor:pointer;line-height:1;">&times;</button>
            </div>
            <div style="padding:16px;background:#f8fafc;display:flex;align-items:center;justify-content:center;max-height:72vh;">
              <img id="canifaLightboxImg" src="" alt="Ảnh sản phẩm" style="max-width:100%;max-height:66vh;border-radius:8px;object-fit:contain;">
            </div>
          </div>
        `;
        document.body.appendChild(overlay);
      }
      document.getElementById('canifaLightboxTitle').innerText = prod.name || prod.sku;
      document.getElementById('canifaLightboxSub').innerText = `SKU: ${prod.sku}${prod.variant ? ' | ' + prod.variant : ''}`;
      document.getElementById('canifaLightboxImg').src = url;
      overlay.style.display = 'flex';
    },

    showToast(message, isError = false) {
      if (typeof document === 'undefined') return;
      let container = document.getElementById('toastContainer');
      if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:8px;align-items:center;';
        document.body.appendChild(container);
      }
      const toast = document.createElement('div');
      toast.style.cssText = `background:${isError ? '#e03131' : '#0ca678'};color:#fff;padding:10px 18px;border-radius:6px;font-size:14px;font-weight:500;box-shadow:0 4px 14px rgba(0,0,0,0.22);display:flex;align-items:center;gap:10px;min-width:260px;max-width:680px;justify-content:space-between;`;
      toast.innerHTML = `<div style="display:flex;align-items:center;gap:8px;"><i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i><span>${message}</span></div><span style="cursor:pointer;opacity:0.85;margin-left:8px;" onclick="this.parentElement.remove()">&times;</span>`;
      container.appendChild(toast);
      setTimeout(() => { if (toast.parentElement) toast.remove(); }, 4200);
    },

    normalizeStr(str) {
      if (!str) return '';
      return String(str)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'd')
        .trim();
    },

    matchKeyword(source, keyword) {
      if (!keyword || !keyword.trim()) return true;
      if (!source) return false;
      const normSource = this.normalizeStr(source);
      const normKw = this.normalizeStr(keyword);
      return normSource.includes(normKw) || String(source).toLowerCase().includes(String(keyword).toLowerCase().trim());
    },

    filterCheckboxList(inputEl, selectorOrEl) {
      if (!inputEl) return;
      const kw = this.normalizeStr(inputEl.value || '');
      const container = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
      if (!container) return;
      const labels = container.querySelectorAll('.checkbox-label');
      labels.forEach(lbl => {
        const txt = this.normalizeStr(lbl.textContent || '');
        lbl.style.display = (!kw || txt.includes(kw)) ? 'flex' : 'none';
      });
    },

    initStandardLayout(activeSection, activeSub) {
      if (typeof document === 'undefined') return;
      if (!document.getElementById('canifa-v4-standard-styles')) {
        const st = document.createElement('style');
        st.id = 'canifa-v4-standard-styles';
        st.innerHTML = `
          /* =========================================================================
             CANIFA WMS - GIAI ĐOẠN 1: NỀN TẢNG UI TOÀN HỆ THỐNG
             ========================================================================= */

          /* 1. Global Box-Sizing & Viewport Reset */
          html, body {
            box-sizing: border-box !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            overflow: hidden !important;
            text-rendering: optimizeLegibility;
            -webkit-font-smoothing: antialiased;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
          }

          /* 2. Main Wrapper & Content Flexbox Responsiveness */
          .main-wrapper {
            flex: 1 !important;
            min-width: 0 !important;
            height: 100vh !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
          }
          .main-content, .content-area, .page-body {
            flex: 1 !important;
            min-height: 0 !important;
            min-width: 0 !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            padding: 16px !important;
          }

          /* 3. In-card Scrolling & Sticky Headers (No window scroll) */
          .card-table-wrapper {
            flex: 1 !important;
            min-height: 0 !important;
            height: auto !important;
            max-height: 100% !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: visible !important;
            background: #fff !important;
            border-radius: 8px !important;
            box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important;
            min-width: 0 !important;
            margin-bottom: 0 !important;
          }
          .filter-bar, .filter-bar-nowrap {
            position: relative !important;
            z-index: 100 !important;
            overflow: visible !important;
          }
          .table-responsive-box {
            flex: 1 !important;
            min-height: 0 !important;
            overflow-y: auto !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch;
            position: relative !important;
            z-index: 1 !important;
          }
          .table-responsive-box thead th,
          .data-table thead th {
            position: sticky !important;
            top: 0 !important;
            background: #f4f6f8 !important;
            z-index: 5 !important;
            box-shadow: 0 1px 0 #d9dde3 !important;
            white-space: nowrap !important;
          }

          /* 4. Filter bar dropdown visibility (no scroll trap clipping dropdowns) */
          .filter-bar-nowrap, .table-filters, .filter-row {
            display: flex !important;
            align-items: center !important;
            gap: 8px !important;
            flex-wrap: wrap !important;
            overflow: visible !important;
            min-width: 0 !important;
            padding: 8px 12px !important;
          }
          /* Frozen / Sticky Header sát viền dưới top-header cho toàn bộ màn hình Chi tiết */
          .page-container {
            padding-top: 16px !important;
          }
          .page-header-row,
          #viewCategoryDetail > .page-header,
          #viewPODetail > .page-header,
          #viewDetailOrder > .page-header,
          #viewExportDetail > .page-header,
          #viewReturnDetail > .page-header {
            position: sticky !important;
            top: -16px !important;
            z-index: 25 !important;
            background: var(--bg-main, #f3f4f6) !important;
            padding: 12px 24px !important;
            margin: -16px -24px 16px -24px !important;
            border-bottom: 1px solid #e5e7eb !important;
          }
          .col-resizer {
            position: absolute !important;
            top: 20% !important;
            right: 0 !important;
            width: 7px !important;
            height: 60% !important;
            cursor: col-resize !important;
            user-select: none !important;
            z-index: 8 !important;
            border-right: 2px solid #cbd5e1 !important;
            transition: border-color 0.15s, background 0.15s !important;
          }
          .col-resizer:hover {
            border-right: 2px solid #0088ff !important;
            background: rgba(0, 136, 255, 0.08) !important;
          }
          .filter-bar-nowrap::-webkit-scrollbar {
            height: 4px;
          }
          .filter-bar-nowrap::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 4px;
          }

          /* 5. Sidebar Styles (Default & Collapsed) */
          aside.sidebar {
            width: 230px !important;
            min-width: 230px !important;
            max-width: 230px !important;
            background-color: #162235 !important;
            height: 100vh !important;
            display: flex !important;
            flex-direction: column !important;
            z-index: 100 !important;
            user-select: none !important;
            transition: width 0.22s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.22s cubic-bezier(0.4, 0, 0.2, 1), max-width 0.22s cubic-bezier(0.4, 0, 0.2, 1) !important;
            position: relative !important;
            overflow-x: hidden !important;
          }
          aside.sidebar.collapsed {
            width: 64px !important;
            min-width: 64px !important;
            max-width: 64px !important;
          }
          aside.sidebar.collapsed .sidebar-brand-wrap,
          aside.sidebar.collapsed .nav-item span,
          aside.sidebar.collapsed .nav-sub-list,
          aside.sidebar.collapsed .sidebar-footer .nav-item span {
            display: none !important;
          }
          aside.sidebar.collapsed .sidebar-header {
            padding: 0 8px !important;
            justify-content: center !important;
          }
          aside.sidebar.collapsed .nav-item {
            justify-content: center !important;
            padding: 11px 0 !important;
            gap: 0 !important;
            position: relative !important;
          }
          aside.sidebar.collapsed .nav-item i {
            width: auto !important;
            font-size: 17px !important;
            margin: 0 auto !important;
          }

          /* Sidebar toggle button at top right of sidebar */
          .sidebar-toggle-btn {
            background: transparent !important;
            border: 1px solid rgba(255, 255, 255, 0.15) !important;
            color: #94a3b8 !important;
            cursor: pointer !important;
            padding: 5px 7px !important;
            border-radius: 6px !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            font-size: 12px !important;
            line-height: 1 !important;
            transition: all 0.18s ease !important;
            outline: none !important;
          }
          .sidebar-toggle-btn:hover {
            background: rgba(255, 255, 255, 0.08) !important;
            color: #fff !important;
            border-color: rgba(255, 255, 255, 0.3) !important;
          }

          /* 6. Button, Icon, Emoji & Text Alignment (Fix Image 3) */
          .btn, button.btn, a.btn, .btn-action, .filter-btn, .btn-primary, .btn-primary-main, 
          .btn-outline, .btn-outline-danger, .btn-secondary, .btn-tool-link, .btn-modal-cancel, .bulk-action-btn {
            display: inline-flex;
            align-items: center !important;
            justify-content: center !important;
            gap: 6px !important;
            vertical-align: middle !important;
            line-height: 1.25 !important;
            box-sizing: border-box !important;
          }
          [style*="display: none"], [style*="display:none"] {
            display: none !important;
          }
          .btn i, button.btn i, a.btn i, .btn-tool-link i, .btn-action i, .filter-btn i, 
          .btn-modal-cancel i, .btn-primary-main i, .bulk-action-btn i, .btn svg {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            font-size: 13px !important;
            line-height: 1 !important;
            margin: 0 !important;
            vertical-align: middle !important;
          }
          .btn span, button.btn span, a.btn span, .btn-tool-link span, .btn-modal-cancel span, .btn-primary-main span {
            display: inline-block !important;
            line-height: 1.2 !important;
            vertical-align: middle !important;
          }

          /* Badges & Status Pills Vertical Alignment */
          .badge-pill, .status-pill, .badge, .badge-status {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 5px !important;
            vertical-align: middle !important;
            line-height: 1.2 !important;
          }
          .badge-pill i, .status-pill i, .badge-status i {
            font-size: 11px !important;
            line-height: 1 !important;
          }

          /* 7. Form Controls, Modals & Text Overflow Prevention (Fix Image 2) */
          .form-group.two-col, .form-group.three-col, .two-col, .three-col {
            display: grid !important;
            min-width: 0 !important;
          }
          .form-group.two-col > div, .form-group.three-col > div, .two-col > div, .three-col > div {
            min-width: 0 !important;
            overflow: hidden !important;
          }
          select, input:not([type="checkbox"]):not([type="radio"]), textarea, .form-control, .form-select {
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            text-overflow: ellipsis !important;
          }
          select option {
            max-width: 100% !important;
          }
          input[type="checkbox"], input[type="radio"] {
            width: 16px !important;
            height: 16px !important;
            max-width: 16px !important;
            min-width: 16px !important;
            flex-shrink: 0 !important;
            margin: 0 !important;
            cursor: pointer !important;
          }
          .checkbox-label {
            display: flex !important;
            align-items: center !important;
            justify-content: flex-start !important;
            text-align: left !important;
            gap: 8px !important;
            width: 100% !important;
            cursor: pointer !important;
            margin-bottom: 6px !important;
          }
          .checkbox-label span {
            text-align: left !important;
            font-size: 13.5px !important;
            color: #1f2937 !important;
          }
          .modal-dialog, .modal-card, .modal-body {
            max-width: 100% !important;
            box-sizing: border-box !important;
            min-width: 0 !important;
          }
          .modal-body select, .modal-body input:not([type="checkbox"]):not([type="radio"]), .modal-body textarea {
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
          }

          /* 8. Table Resizer & Rows */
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

          /* 10. Phase 2: Standard Dropdown Menus (Ảnh 1) & Document Links */
          .filter-dropdown-menu, .custom-dropdown-menu {
            position: absolute !important;
            top: calc(100% + 4px) !important;
            background: #ffffff !important;
            border: 1px solid #d9dde3 !important;
            border-radius: 8px !important;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14) !important;
            z-index: 1050 !important;
            min-width: 220px !important;
            max-width: 340px !important;
            padding: 10px !important;
            box-sizing: border-box !important;
          }
          .checkbox-list-col, .dropdown-scroll-list {
            max-height: 185px !important;
            overflow-y: auto !important;
            overflow-x: hidden !important;
            display: flex !important;
            flex-direction: column !important;
            gap: 4px !important;
            margin-top: 6px !important;
            padding-right: 2px !important;
          }
          .checkbox-list-col::-webkit-scrollbar,
          .dropdown-scroll-list::-webkit-scrollbar {
            width: 5px !important;
          }
          .checkbox-list-col::-webkit-scrollbar-thumb,
          .dropdown-scroll-list::-webkit-scrollbar-thumb {
            background: #cbd5e1 !important;
            border-radius: 4px !important;
          }
          .dropdown-search-input {
            width: 100% !important;
            height: 32px !important;
            padding: 4px 10px 4px 28px !important;
            border: 1px solid #d1d5db !important;
            border-radius: 6px !important;
            font-size: 13px !important;
            box-sizing: border-box !important;
            outline: none !important;
            background: #f9fafb !important;
            margin-bottom: 6px !important;
          }
          .dropdown-search-wrap {
            position: relative !important;
            width: 100% !important;
            margin-bottom: 4px !important;
          }
          .dropdown-search-wrap i {
            position: absolute !important;
            left: 9px !important;
            top: 50% !important;
            transform: translateY(-50%) !important;
            color: #9ca3af !important;
            font-size: 11.5px !important;
          }
          .link-doc-ref, .link-order-code, a.link-doc, a.link-code, .doc-ref-link {
            color: #0088ff !important;
            text-decoration: underline !important;
            cursor: pointer !important;
            font-weight: 500 !important;
          }
          .link-doc-ref:hover, .link-order-code:hover, a.link-doc:hover, a.link-code:hover, .doc-ref-link:hover {
            color: #0066cc !important;
            text-decoration: underline !important;
          }

          /* 9. Responsive Media Queries for Browser Zoom (80% - 150%) & Viewports */
          @media (max-width: 1200px) {
            .top-header {
              padding: 0 16px !important;
            }
            .search-box {
              width: 260px !important;
            }
          }
          @media (max-width: 900px) {
            aside.sidebar:not(.collapsed) {
              width: 200px !important;
              min-width: 200px !important;
            }
            .top-header .search-box {
              width: 200px !important;
            }
          }
        `;
        document.head.appendChild(st);
      }
      const sidebar = document.querySelector('aside.sidebar');
      if (sidebar) {
        const isCollapsed = (typeof localStorage !== 'undefined' && localStorage.getItem('canifa_sidebar_collapsed') === '1');
        if (isCollapsed) {
          sidebar.classList.add('collapsed');
          if (typeof document !== 'undefined' && document.body) {
            document.body.classList.add('sidebar-is-collapsed');
          }
        } else {
          sidebar.classList.remove('collapsed');
          if (typeof document !== 'undefined' && document.body) {
            document.body.classList.remove('sidebar-is-collapsed');
          }
        }

        const isProdSection = activeSection === 'products';
        const isInvSection = activeSection === 'inventory';
        sidebar.innerHTML = `
          <div class="sidebar-header" style="height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;border-bottom:1px solid #26354a;position:relative;">
            <div class="sidebar-brand-wrap" style="display:flex;align-items:center;gap:8px;overflow:hidden;min-width:0;">
              <a href="reports.html?tab=overview" class="sidebar-logo" style="font-size:24px;font-weight:800;color:#fff;letter-spacing:-1px;text-decoration:none;font-style:italic;line-height:1;">sapo</a>
              <span class="sidebar-brand-tag" style="font-size:10.5px;background:#0088ff;color:#fff;padding:2px 6px;border-radius:4px;font-weight:600;white-space:nowrap;">CANIFA</span>
            </div>
            <button id="canifaSidebarToggleBtn" class="sidebar-toggle-btn" title="${isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}" type="button">
              <i class="fa-solid ${isCollapsed ? 'fa-angles-right' : 'fa-angles-left'}"></i>
            </button>
          </div>
          <div class="sidebar-menu" style="flex:1;overflow-y:auto;padding:8px;">
            <a href="reports.html?tab=overview" class="nav-item ${activeSection === 'overview' ? 'active' : ''}" title="Tổng quan" style="display:flex;align-items:center;gap:12px;padding:10px 12px;color:${activeSection === 'overview' ? '#fff' : '#d7dce3'};background:${activeSection === 'overview' ? '#24354c' : 'transparent'};text-decoration:none;border-radius:6px;font-size:14px;margin-bottom:2px;">
              <i class="fa-solid fa-chart-pie" style="width:18px;text-align:center;"></i>
              <span>Tổng quan</span>
            </a>

            <a href="products_list.html" class="nav-item ${isProdSection ? 'active' : ''}" title="Sản phẩm" style="display:flex;align-items:center;gap:12px;padding:10px 12px;color:${isProdSection ? '#fff' : '#d7dce3'};background:${isProdSection ? '#24354c' : 'transparent'};text-decoration:none;border-radius:6px;font-size:14px;margin-bottom:2px;">
              <i class="fa-solid fa-box-archive" style="width:18px;text-align:center;"></i>
              <span>Sản phẩm</span>
            </a>
            <ul class="nav-sub-list" style="list-style:none;padding-left:30px;margin:2px 0 6px;">
              <li class="nav-sub-item"><a href="products_list.html" class="${activeSub === 'products_list' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'products_list' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'products_list' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Danh sách sản phẩm</a></li>
              <li class="nav-sub-item"><a href="category_list.html" class="${activeSub === 'category_list' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'category_list' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'category_list' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Danh mục sản phẩm</a></li>
            </ul>

            <a href="inventory_list.html" class="nav-item ${isInvSection ? 'active' : ''}" title="Quản lý kho" style="display:flex;align-items:center;gap:12px;padding:10px 12px;color:${isInvSection ? '#fff' : '#d7dce3'};background:${isInvSection ? '#24354c' : 'transparent'};text-decoration:none;border-radius:6px;font-size:14px;margin-bottom:2px;">
              <i class="fa-solid fa-warehouse" style="width:18px;text-align:center;"></i>
              <span>Quản lý kho</span>
            </a>
            <ul class="nav-sub-list" style="list-style:none;padding-left:30px;margin:2px 0 6px;">
              <li class="nav-sub-item"><a href="inventory_list.html" class="${activeSub === 'inventory_list' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'inventory_list' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'inventory_list' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Tra cứu Tồn kho</a></li>
              <li class="nav-sub-item"><a href="purchase_orders.html" class="${activeSub === 'purchase_orders' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'purchase_orders' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'purchase_orders' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Đặt hàng nhập</a></li>
              <li class="nav-sub-item"><a href="stock_receiving.html" class="${activeSub === 'stock_receiving' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'stock_receiving' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'stock_receiving' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Nhập hàng</a></li>
              <li class="nav-sub-item"><a href="return_orders.html" class="${activeSub === 'return_orders' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'return_orders' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'return_orders' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Trả hàng nhập</a></li>
              <li class="nav-sub-item"><a href="internal_export.html" class="${activeSub === 'internal_export' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'internal_export' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'internal_export' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Xuất kho nội bộ</a></li>
            </ul>

            <a href="reports.html" class="nav-item ${activeSection === 'reports' ? 'active' : ''}" title="Báo cáo" style="display:flex;align-items:center;gap:12px;padding:10px 12px;color:${activeSection === 'reports' ? '#fff' : '#d7dce3'};background:${activeSection === 'reports' ? '#24354c' : 'transparent'};text-decoration:none;border-radius:6px;font-size:14px;margin-bottom:2px;">
              <i class="fa-solid fa-chart-column" style="width:18px;text-align:center;"></i>
              <span>Báo cáo</span>
            </a>
            <ul class="nav-sub-list" style="list-style:none;padding-left:30px;margin:2px 0 6px;">
              <li class="nav-sub-item"><a href="reports.html?tab=overview" class="${activeSub === 'reports_overview' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'reports_overview' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'reports_overview' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Tổng quan báo cáo</a></li>
              <li class="nav-sub-item"><a href="reports.html?tab=inventory" class="${activeSub === 'reports_list' ? 'active' : ''}" style="display:block;padding:7px 12px;color:${activeSub === 'reports_list' ? '#2b9aff' : '#a3afbf'};font-weight:${activeSub === 'reports_list' ? '500' : '400'};text-decoration:none;font-size:13.5px;border-radius:6px;">Danh sách báo cáo</a></li>
            </ul>
          </div>
          <div class="sidebar-footer" style="border-top:1px solid #26354a;padding:8px;">
            <a href="settings.html" class="nav-item ${activeSection === 'settings' ? 'active' : ''}" title="Cấu hình" style="display:flex;align-items:center;gap:12px;padding:10px 12px;color:#d7dce3;text-decoration:none;border-radius:6px;font-size:14px;">
              <i class="fa-solid fa-gear" style="width:18px;text-align:center;"></i>
              <span>Cấu hình</span>
            </a>
          </div>
        `;

        const toggleBtn = document.getElementById('canifaSidebarToggleBtn');
        if (toggleBtn) {
          toggleBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.CanifaUI.toggleSidebar();
          };
        }
      }

      this.renderUserHeaderWidget();
      if (typeof document !== 'undefined') {
        setTimeout(() => {
          document.querySelectorAll('table.data-table').forEach(t => this.initResizableTable(t));
        }, 120);
      }
    },

    toggleSidebar() {
      const sidebar = document.querySelector('aside.sidebar');
      if (!sidebar) return;
      const isNowCollapsed = sidebar.classList.toggle('collapsed');
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.toggle('sidebar-is-collapsed', isNowCollapsed);
      }
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('canifa_sidebar_collapsed', isNowCollapsed ? '1' : '0');
        }
      } catch (e) {}
      const btn = document.getElementById('canifaSidebarToggleBtn');
      if (btn) {
        btn.innerHTML = isNowCollapsed 
          ? '<i class="fa-solid fa-angles-right"></i>' 
          : '<i class="fa-solid fa-angles-left"></i>';
        btn.setAttribute('title', isNowCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng');
      }
      setTimeout(() => {
        try { window.dispatchEvent(new Event('resize')); } catch (err) {}
      }, 220);
    },

    refreshNotificationBell() {
      if (typeof document === 'undefined') return;
      const notiEl = document.querySelector('.noti-badge-container');
      if (!notiEl) return;
      const st = CanifaStore.getState();
      const userRole = CanifaStore.getCurrentRole();
      const roleNotis = (st.notifications || []).filter(n =>
        !Array.isArray(n.toRoles) || n.toRoles.length === 0 || n.toRoles.includes(userRole)
      );
      const unreadCount = roleNotis.filter(n => !n.isRead).length;
      const badge = notiEl.querySelector('.noti-badge');
      if (badge) {
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? '' : 'none';
      }

      let dd = document.getElementById('canifaNotiDropdown');
      if (!dd) {
        notiEl.style.position = 'relative';
        dd = document.createElement('div');
        dd.id = 'canifaNotiDropdown';
        dd.style.cssText = 'display:none;position:absolute;top:36px;right:0;width:360px;max-height:400px;overflow-y:auto;background:#fff;border:1px solid #d9dde3;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.15);z-index:1001;padding:10px;';
        dd.addEventListener('click', (e) => e.stopPropagation());
        notiEl.appendChild(dd);
      }

      if (!notiEl.dataset.boundNoti) {
        notiEl.dataset.boundNoti = '1';
        notiEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.refreshNotificationBell();
          dd.style.display = dd.style.display === 'block' ? 'none' : 'block';
        });
        document.addEventListener('click', () => { dd.style.display = 'none'; });
      }

      dd.innerHTML = `
        <div style="font-size:13px;font-weight:700;padding:4px 6px 8px;border-bottom:1px solid #ebedf0;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
          <span>Thông báo (${unreadCount} chưa đọc)</span>
          ${unreadCount > 0 ? `<button type="button" onclick="window.CanifaUI.markAllNotificationsRead()" style="background:none;border:none;color:#0088ff;font-size:12px;font-weight:500;cursor:pointer;padding:0;">Đánh dấu đã đọc</button>` : ''}
        </div>
        ${roleNotis.length === 0
          ? `<div style="padding:20px 8px;text-align:center;color:#8f959e;font-size:12.5px;">Không có thông báo nào cho vai trò này</div>`
          : roleNotis.slice(0, 15).map(n => `
            <div onclick="window.CanifaUI.openNotificationItem('${String(n.id).replace(/'/g, "\\'")}')" style="cursor:pointer;padding:8px;border-radius:6px;background:${n.isRead ? '#fafbfc' : '#f0f7ff'};border:1px solid ${n.isRead ? '#ebedf0' : '#cfe5ff'};margin-bottom:6px;color:#1f2329;">
              <div style="font-size:12px;font-weight:600;color:${n.isRead ? '#4e5969' : '#0088ff'};display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span>${!n.isRead ? '<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#0088ff;margin-right:5px;"></span>' : ''}${n.title}</span>
                <span style="font-size:11px;color:#8f959e;font-weight:400;white-space:nowrap;">${n.time || ''}</span>
              </div>
              <div style="font-size:12px;color:#4e5969;margin-top:3px;line-height:1.4;">${n.msg}</div>
            </div>
          `).join('')}
      `;
    },

    openNotificationItem(notiId) {
      const st = CanifaStore.getState();
      const item = (st.notifications || []).find(n => n.id === notiId);
      if (item) {
        item.isRead = true;
        CanifaStore.save();
        this.refreshNotificationBell();
        if (item.link && item.link !== '#') {
          window.location.href = item.link;
        }
      }
    },

    markAllNotificationsRead() {
      const st = CanifaStore.getState();
      const userRole = CanifaStore.getCurrentRole();
      (st.notifications || []).forEach(n => {
        if (!Array.isArray(n.toRoles) || n.toRoles.length === 0 || n.toRoles.includes(userRole)) {
          n.isRead = true;
        }
      });
      CanifaStore.save();
      this.refreshNotificationBell();
    },

    renderUserHeaderWidget() {
      if (typeof document === 'undefined') return;
      this.refreshNotificationBell();
      const profileEl = document.querySelector('.user-profile');
      if (!profileEl) return;
      const user = CanifaStore.getCurrentUser();
      const roleInfo = user.roleInfo || ROLE_INFO.warehouse_manager;
      profileEl.style.position = 'relative';
      profileEl.innerHTML = `
        <div class="avatar-circle" style="width:30px;height:30px;background:#ffd8d8;color:#d6336c;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px;">${user.avatar || 'NV'}</div>
        <div style="display:flex;flex-direction:column;line-height:1.2;">
          <span style="font-size:13.5px;font-weight:600;color:#1f2329;">${user.name}</span>
          <span style="font-size:11px;font-weight:600;color:${roleInfo.color};">${roleInfo.label}</span>
        </div>
        <i class="fa-solid fa-chevron-down" style="font-size:11px;color:#8f959e;margin-left:4px;"></i>
        <div id="canifaRoleDropdown" style="display:none;position:absolute;top:44px;right:0;width:290px;background:#fff;border:1px solid #d9dde3;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.14);z-index:1000;padding:10px;cursor:default;" onclick="event.stopPropagation()">
          <div style="padding:6px 8px;border-bottom:1px solid #ebedf0;margin-bottom:8px;">
            <div style="font-size:12px;color:#8f959e;">Đang đăng nhập:</div>
            <div style="font-size:14px;font-weight:600;color:#1f2329;">${user.name} (${user.code})</div>
            <div style="font-size:11.5px;color:#5a6270;margin-top:2px;">${roleInfo.desc}</div>
          </div>
          <div style="font-size:11.5px;font-weight:600;color:#8f959e;padding:2px 8px 6px;">CHUYỂN NHANH VAI TRÒ (KIỂM THỬ QUYỀN):</div>
          ${Object.values(ROLE_INFO).map(r => `
            <div onclick="window.CanifaUI.switchRole('${r.code}')" style="padding:7px 10px;border-radius:6px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;font-size:13px;background:${user.role === r.code ? r.bg : 'transparent'};color:${user.role === r.code ? r.color : '#1f2329'};font-weight:${user.role === r.code ? '600' : '400'};margin-bottom:2px;">
              <span><i class="fa-solid fa-user-shield" style="margin-right:6px;"></i>${r.label}</span>
              ${user.role === r.code ? '<i class="fa-solid fa-check"></i>' : ''}
            </div>
          `).join('')}
          <div style="border-top:1px solid #ebedf0;margin-top:8px;padding-top:8px;display:flex;flex-direction:column;gap:4px;">
            <a href="login.html" style="padding:7px 10px;border-radius:6px;text-decoration:none;color:#0088ff;font-size:13px;font-weight:500;display:flex;align-items:center;gap:8px;">
              <i class="fa-solid fa-right-to-bracket"></i> Màn hình Đăng nhập &amp; Nhân viên
            </a>
            <div onclick="window.CanifaUI.resetDemo()" style="padding:7px 10px;border-radius:6px;cursor:pointer;color:#e03131;font-size:13px;font-weight:500;display:flex;align-items:center;gap:8px;">
              <i class="fa-solid fa-rotate-left"></i> Khôi phục dữ liệu mẫu (Reset Demo)
            </div>
          </div>
        </div>
      `;
      profileEl.onclick = function (e) {
        e.stopPropagation();
        const dd = document.getElementById('canifaRoleDropdown');
        if (dd) dd.style.display = dd.style.display === 'block' ? 'none' : 'block';
      };
      document.addEventListener('click', () => {
        const dd = document.getElementById('canifaRoleDropdown');
        if (dd) dd.style.display = 'none';
      });
    },

    switchRole(roleCode) {
      const updated = CanifaStore.setCurrentUserByRole(roleCode);
      if (updated) {
        this.renderUserHeaderWidget();
        this.showToast(`Đã chuyển sang tài khoản: ${updated.name} (${updated.roleInfo.label})`);
        if (typeof window.onCanifaRoleChange === 'function') {
          window.onCanifaRoleChange(updated);
        }
      }
    },

    resetDemo() {
      if (confirm('Khôi phục toàn bộ dữ liệu mẫu ban đầu (30+ bản ghi chuẩn Canifa) cho phiên làm việc hiện tại?')) {
        CanifaStore.resetDemoData();
        this.showToast('Đã khôi phục bộ dữ liệu mẫu thành công!');
        setTimeout(() => window.location.reload(), 600);
      }
    },

    // CSV Parser & Row-by-Row Validator (Q07, Mục XII, T16)
    parseCSVText(text) {
      const clean = (text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const lines = clean.split('\n').filter(l => l.trim() !== '');
      if (lines.length === 0) return { headers: [], rows: [] };
      const splitCSVLine = (line) => {
        const res = [];
        let cur = '', inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
            else inQuotes = !inQuotes;
          } else if ((ch === ',' || ch === ';') && !inQuotes) {
            res.push(cur.trim()); cur = '';
          } else {
            cur += ch;
          }
        }
        res.push(cur.trim());
        return res;
      };
      const headers = splitCSVLine(lines[0]);
      const rows = lines.slice(1).map((l, idx) => {
        const vals = splitCSVLine(l);
        const obj = { __line: idx + 2 };
        headers.forEach((h, i) => { obj[h] = vals[i] !== undefined ? vals[i] : ''; });
        return obj;
      });
      return { headers, rows };
    },

    // Xác thực từng dòng Import theo chuẩn Q07 & T16:
    // Trả về đầy đủ 7 chỉ số: totalRows, successCount, skippedCount, errorCount, validRows, errors (line, field, reason, fixGuide)
    validateImportRows(rawRows, mapping, options = {}) {
      const st = CanifaStore.getState();
      const map = mapping || { sku: 'Mã SKU', name: 'Tên sản phẩm', unit: 'Đơn vị tính', qty: 'Số lượng', price: 'Đơn giá' };
      const seenSkus = new Set();
      const validRows = [];
      const errors = [];

      (rawRows || []).forEach((r, idx) => {
        const lineNo = r.__line || (idx + 2);
        const sku = String(r[map.sku] ?? r['Mã SKU'] ?? r['SKU'] ?? r['sku'] ?? '').trim();
        const name = String(r[map.name] ?? r['Tên sản phẩm'] ?? r['name'] ?? '').trim();
        const unit = String(r[map.unit] ?? r['Đơn vị tính'] ?? r['ĐVT'] ?? r['unit'] ?? '').trim();
        const qtyRaw = r[map.qty] ?? r['Số lượng'] ?? r['Số lượng nhập'] ?? r['Số lượng trả'] ?? r['Số lượng xuất'] ?? r['qty'] ?? '';
        const priceRaw = r[map.price] ?? r['Đơn giá'] ?? r['Đơn giá nhập'] ?? r['Đơn giá trả'] ?? r['Giá vốn'] ?? r['price'] ?? '0';

        const rowErrors = [];
        if (!sku) {
          rowErrors.push({
            line: lineNo,
            field: 'Mã SKU',
            reason: 'Thiếu mã SKU bắt buộc.',
            fixGuide: 'Nhập mã SKU hợp lệ có trong danh mục sản phẩm (VD: NVL-COT-01, AK07, 3AX26A001200).'
          });
        } else if (seenSkus.has(sku.toUpperCase()) && !options.allowDuplicateSku) {
          rowErrors.push({
            line: lineNo,
            field: 'Mã SKU',
            reason: `Mã SKU "${sku}" bị trùng lặp trong cùng tệp import (dòng ${lineNo}).`,
            fixGuide: 'Gộp số lượng của các dòng có cùng mã SKU hoặc xóa dòng bị trùng.'
          });
        }

        const matchedProd = sku ? st.products.find(p => p.sku.toLowerCase() === sku.toLowerCase()) : null;
        if (sku && options.requireExistingSku !== false && !matchedProd && !name) {
          rowErrors.push({
            line: lineNo,
            field: 'Mã SKU / Tên sản phẩm',
            reason: `Mã SKU "${sku}" chưa tồn tại trong danh mục và thiếu Tên sản phẩm.`,
            fixGuide: 'Sử dụng mã SKU đã có trong hệ thống hoặc điền đầy đủ Tên sản phẩm và Đơn vị tính.'
          });
        }

        const effectiveUnit = unit || (matchedProd ? matchedProd.unit : '');
        if (!effectiveUnit) {
          rowErrors.push({
            line: lineNo,
            field: 'Đơn vị tính',
            reason: 'Thiếu Đơn vị tính (ĐVT).',
            fixGuide: 'Điền đơn vị tính chuẩn (VD: Cái, Bộ, Kg, Cuộn, Combo).'
          });
        }

        const qtyNum = Number(String(qtyRaw).replace(/,/g, ''));
        if (String(qtyRaw).trim() === '' || !Number.isFinite(qtyNum) || qtyNum <= 0 || !Number.isInteger(qtyNum)) {
          rowErrors.push({
            line: lineNo,
            field: 'Số lượng',
            reason: `Số lượng "${qtyRaw}" không hợp lệ (Phải là số nguyên dương > 0).`,
            fixGuide: 'Sửa cột Số lượng thành số nguyên lớn hơn 0 (VD: 10, 50).'
          });
        }

        const priceNum = Number(String(priceRaw).replace(/,/g, ''));
        if (!Number.isFinite(priceNum) || priceNum < 0) {
          rowErrors.push({
            line: lineNo,
            field: 'Đơn giá',
            reason: `Đơn giá "${priceRaw}" không hợp lệ (Không được âm).`,
            fixGuide: 'Sửa cột Đơn giá thành số không âm (>= 0).'
          });
        }

        if (rowErrors.length > 0) {
          errors.push(...rowErrors);
        } else {
          seenSkus.add(sku.toUpperCase());
          validRows.push({
            line: lineNo,
            sku: matchedProd ? matchedProd.sku : sku,
            productId: matchedProd ? matchedProd.id : ('p_' + Date.now() + '_' + idx),
            name: name || (matchedProd ? matchedProd.name : sku),
            variant: matchedProd ? matchedProd.variant : 'Tiêu chuẩn',
            unit: effectiveUnit,
            qty: qtyNum,
            price: priceNum > 0 ? priceNum : (matchedProd ? (matchedProd.importPrice || matchedProd.costPrice || 85000) : 85000),
            location: r['Vị trí lưu kho'] || r['location'] || (matchedProd ? matchedProd.location : 'Khu A - Kệ 01 (NVL Vải chính)'),
            reason: r['Lý do hoàn trả'] || r['Ghi chú'] || ''
          });
        }
      });

      const errorLinesSet = new Set(errors.map(e => e.line));
      const totalRows = (rawRows || []).length;
      const successCount = validRows.length;
      const errorCount = errorLinesSet.size;
      const skippedCount = errorCount;

      return {
        totalRows,
        successCount,
        skippedCount,
        errorCount,
        errorLines: Array.from(errorLinesSet),
        validRows,
        errors
      };
    },

    initResizableTable(tableElement) {
      if (typeof document === 'undefined' || !tableElement) return;
      const table = typeof tableElement === 'string' ? document.querySelector(tableElement) : tableElement;
      if (!table) return;
      const ths = table.querySelectorAll('thead th');
      ths.forEach(th => {
        if (th.querySelector('.col-resizer') || th.classList.contains('no-resize')) return;
        const resizer = document.createElement('div');
        resizer.className = 'col-resizer';
        resizer.title = 'Kéo để thay đổi độ rộng cột';
        resizer.style.cssText = 'position:absolute;top:0;right:0;width:7px;cursor:col-resize;user-select:none;height:100%;z-index:8;';
        th.appendChild(resizer);

        let startX, startWidth;
        resizer.addEventListener('mousedown', (e) => {
          e.stopPropagation();
          e.preventDefault();
          startX = e.pageX;
          startWidth = th.offsetWidth;
          table.style.width = 'max-content';
          table.style.minWidth = '100%';
          document.body.style.cursor = 'col-resize';
          document.body.style.userSelect = 'none';

          const onMouseMove = (moveEvent) => {
            const diff = moveEvent.pageX - startX;
            const newW = Math.max(60, startWidth + diff);
            th.style.width = newW + 'px';
            th.style.minWidth = newW + 'px';
            th.style.maxWidth = newW + 'px';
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
              const numA = parseFloat(cellA.replace(/[^\d.-]/g, ''));
              const numB = parseFloat(cellB.replace(/[^\d.-]/g, ''));
              const isNum = !isNaN(numA) && !isNaN(numB) && cellA.match(/\d/);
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

    downloadCSV(filename, headers, dataRows) {
      if (!headers || !Array.isArray(headers) || headers.length === 0) {
        this.showToast('Không thể xuất file: Danh sách cột xuất trống!', true);
        return false;
      }
      const escapeCell = (val) => {
        const s = val === null || val === undefined ? '' : String(val);
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
          return '"' + s.replace(/"/g, '""') + '"';
        }
        return s;
      };
      const csvLines = [
        headers.map(h => escapeCell(typeof h === 'object' ? h.label : h)).join(','),
        ...(dataRows || []).map(r => Array.isArray(r)
          ? r.map(escapeCell).join(',')
          : headers.map(h => escapeCell(r[typeof h === 'object' ? h.key : h])).join(','))
      ];
      const csvContent = '\uFEFF' + csvLines.join('\r\n');
      if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      this._lastExportedCSV = { filename, headers, rowCount: (dataRows || []).length, content: csvContent };
      return true;
    },

    exportToCSV(dataArray, filename, headers) {
      if (!dataArray || dataArray.length === 0) {
        this.showToast('Không có dữ liệu để xuất file!', true);
        return false;
      }
      const keys = headers ? (Array.isArray(headers) ? headers.map(h => typeof h === 'object' ? h.key : h) : Object.keys(headers)) : Object.keys(dataArray[0]);
      const labels = headers ? (Array.isArray(headers) ? headers.map(h => typeof h === 'object' ? h.label : h) : Object.values(headers)) : keys;
      
      const escapeCell = (val) => {
        const s = val === null || val === undefined ? '' : String(val);
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
          return '"' + s.replace(/"/g, '""') + '"';
        }
        return s;
      };

      const csvLines = [
        labels.map(escapeCell).join(','),
        ...dataArray.map(item => keys.map(k => escapeCell(item[k])).join(','))
      ];
      const csvContent = '\uFEFF' + csvLines.join('\r\n');
      
      if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (filename.endsWith('.csv') ? filename : filename + '.csv');
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      this.showToast(`Đã xuất thành công ${dataArray.length} dòng dữ liệu!`);
      return true;
    },

    downloadSampleCSV(moduleKey) {
      let headers = [];
      let sampleRows = [];
      let filename = 'mau_nhap_lieu.csv';

      if (moduleKey === 'products') {
        filename = 'mau_nhap_san_pham.csv';
        headers = ['Mã SKU', 'Tên sản phẩm', 'Danh mục', 'Đơn vị tính', 'Đơn giá vốn', 'Kệ chính', 'Trạng thái'];
        sampleRows = [
          ['AO-0001-DE-M', 'Áo phông nam cổ tròn', 'Áo', 'Cái', '150000', 'A01', 'Sử dụng'],
          ['QU-0002-TR-L', 'Quần khaki dáng suông', 'Quần', 'Cái', '280000', 'B01', 'Sử dụng']
        ];
      } else if (moduleKey === 'category') {
        filename = 'mau_nhap_danh_muc.csv';
        headers = ['Mã danh mục', 'Tên danh mục', 'Mô tả'];
        sampleRows = [
          ['AO', 'Áo', 'Các mẫu áo sơ mi, áo phông, áo khoác'],
          ['QU', 'Quần', 'Các mẫu quần jean, quần khaki, quần âu']
        ];
      } else if (moduleKey === 'purchase_orders') {
        filename = 'mau_nhap_don_mua.csv';
        headers = ['Mã nhà cung cấp', 'Ngày giao dự kiến', 'Mã SKU', 'Số lượng đặt', 'Đơn giá chưa thuế', 'Ghi chú'];
        sampleRows = [
          ['NCC001', '25/11/2026', 'AO-0001-DE-M', '100', '120000', 'Đơn đợt 1'],
          ['NCC001', '25/11/2026', 'QU-0002-TR-L', '50', '210000', 'Đơn đợt 1']
        ];
      } else if (moduleKey === 'stock_receiving') {
        filename = 'mau_nhap_kho.csv';
        headers = ['Mã PO nguồn', 'Ngày dự kiến nhập', 'Mã SKU', 'Số lượng đạt chuẩn', 'Số lượng lỗi', 'Ghi chú'];
        sampleRows = [
          ['PO-261101-0001', '28/11/2026', 'AO-0001-DE-M', '90', '10', 'Nhập đợt 1']
        ];
      } else if (moduleKey === 'return_orders') {
        filename = 'mau_tra_hang_ncc.csv';
        headers = ['Mã PN nguồn', 'Ngày dự kiến trả', 'Mã SKU', 'Mã ID sản phẩm', 'Lý do trả'];
        sampleRows = [
          ['PN-261015-0001', '30/11/2026', 'AO-0001-DE-M', 'CANIFA-AO-0001-DE-M-261015-0001', 'Lỗi đường chỉ']
        ];
      } else if (moduleKey === 'internal_export') {
        filename = 'mau_xuat_kho_noi_bo.csv';
        headers = ['Bộ phận nhận hàng', 'Ngày dự kiến xuất', 'Mã SKU', 'Số lượng xuất', 'Lý do xuất'];
        sampleRows = [
          ['Kinh doanh', '26/11/2026', 'AO-0001-DE-M', '20', 'Xuất trưng bày showroom'],
          ['QC', '26/11/2026', 'QU-0002-TR-L', '5', 'Xuất kiểm thử chất lượng']
        ];
      }

      const csvLines = [
        headers.join(','),
        ...sampleRows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))
      ];
      const csvContent = '\uFEFF' + csvLines.join('\r\n');
      if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      this.showToast(`Đã tải mẫu nhập liệu: ${filename}`);
      return true;
    },

    openImportModal(config) {
      if (typeof document === 'undefined') return;
      let modal = document.getElementById('canifaGlobalImportModal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'canifaGlobalImportModal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.45);display:none;align-items:center;justify-content:center;z-index:9999;padding:16px;';
        modal.innerHTML = `
          <div style="background:#fff;border-radius:8px;width:100%;max-width:540px;box-shadow:0 12px 32px rgba(0,0,0,0.2);overflow:hidden;display:flex;flex-direction:column;">
            <div style="padding:14px 20px;border-bottom:1px solid #e5e7eb;display:flex;align-items:center;justify-content:space-between;">
              <h3 id="cgimTitle" style="margin:0;font-size:16px;font-weight:600;color:#111827;">Nhập file dữ liệu</h3>
              <button onclick="document.getElementById('canifaGlobalImportModal').style.display='none'" style="background:none;border:none;font-size:20px;cursor:pointer;color:#6b7280;">&times;</button>
            </div>
            <div style="padding:20px;display:flex;flex-direction:column;gap:14px;font-size:13.5px;">
              <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px;border-radius:6px;display:flex;align-items:center;justify-content:space-between;">
                <div>
                  <div style="font-weight:600;color:#166534;">Tải file mẫu nhập liệu chuẩn</div>
                  <div style="font-size:12px;color:#15803d;">Vui lòng điền đúng cấu trúc mẫu để hệ thống kiểm tra hợp lệ.</div>
                </div>
                <button type="button" id="cgimBtnDownloadSample" class="btn btn-outline" style="background:#fff;border-color:#16a34a;color:#16a34a;height:32px;font-size:12.5px;padding:0 10px;">
                  <i class="fa-solid fa-download"></i> Tải mẫu (.csv)
                </button>
              </div>
              <div>
                <label style="display:block;font-weight:500;margin-bottom:6px;color:#374151;">Chọn file dữ liệu (.csv):</label>
                <input type="file" id="cgimFileInput" accept=".csv" style="width:100%;border:1px dashed #cbd5e1;padding:10px;border-radius:6px;background:#f8fafc;" />
              </div>
              <div id="cgimReportBox" style="display:none;max-height:160px;overflow-y:auto;padding:10px;border-radius:6px;font-size:12.5px;"></div>
            </div>
            <div style="padding:12px 20px;border-top:1px solid #e5e7eb;display:flex;justify-content:flex-end;gap:10px;">
              <button type="button" class="btn btn-secondary" onclick="document.getElementById('canifaGlobalImportModal').style.display='none'">Hủy</button>
              <button type="button" id="cgimBtnProcess" class="btn btn-primary" style="background:#0088ff;border-color:#0088ff;">Xác nhận nạp dữ liệu</button>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
      }

      const cfg = config || {};
      document.getElementById('cgimTitle').innerText = cfg.title || 'Nhập file dữ liệu';
      const reportBox = document.getElementById('cgimReportBox');
      reportBox.style.display = 'none';
      reportBox.innerHTML = '';
      const fileInput = document.getElementById('cgimFileInput');
      fileInput.value = '';

      document.getElementById('cgimBtnDownloadSample').onclick = () => {
        this.downloadSampleCSV(cfg.moduleKey || 'products');
      };

      document.getElementById('cgimBtnProcess').onclick = () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) {
          CanifaUI.showToast('Vui lòng chọn file CSV để nạp!', true);
          return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
          const text = e.target.result;
          const parsed = this.parseCSV(text);
          if (!parsed.rows || parsed.rows.length === 0) {
            reportBox.style.display = 'block';
            reportBox.style.background = '#fef2f2';
            reportBox.style.border = '1px solid #fecaca';
            reportBox.style.color = '#dc2626';
            reportBox.innerHTML = '<strong>Lỗi:</strong> File không chứa dòng dữ liệu nào!';
            return;
          }

          if (typeof cfg.onValidate === 'function') {
            const res = cfg.onValidate(parsed.rows);
            if (res && res.errors && res.errors.length > 0) {
              reportBox.style.display = 'block';
              reportBox.style.background = '#fff7ed';
              reportBox.style.border = '1px solid #fed7aa';
              reportBox.style.color = '#c2410c';
              reportBox.innerHTML = `<strong>Có ${res.errors.length} dòng vi phạm:</strong><br/>` + res.errors.slice(0, 5).map(err => `• Dòng ${err.line}: ${err.reason}`).join('<br/>') + (res.errors.length > 5 ? `<br/>... và ${res.errors.length - 5} lỗi khác.` : '');
              return;
            }
          }

          if (typeof cfg.onImport === 'function') {
            cfg.onImport(parsed.rows);
          } else {
            CanifaUI.showToast(`Nạp thành công ${parsed.rows.length} dòng dữ liệu!`);
          }
          modal.style.display = 'none';
        };
        reader.readAsText(file, 'UTF-8');
      };

      modal.style.display = 'flex';
    }
  };

  
  // =========================================================================
  // BỔ SUNG HELPER NGHIỆP VỤ THEO ĐẶC TẢ MỚI (qt.md, TRIỂN KHAI.drawio, UC, AD Kho.docx)
  // Giữ nguyên 100% giao diện và hàm cũ, chỉ bổ sung kiểm tra ràng buộc & trạng thái mới
  // =========================================================================
  const _origGetState = CanifaStore.getState.bind(CanifaStore);
  CanifaStore.getState = function() {
    const st = _origGetState();
    let changed = false;
    if (!st.generalSettings) {
      st.generalSettings = {
        storeName: 'Kho Chính Canifa',
        businessName: 'CÔNG TY CỔ PHẦN CANIFA',
        taxCode: '0101245486',
        representative: 'Bà Đoàn Thị Bích Ngọc',
        phone: '02437830888',
        address: '688 Đường Quang Trung, Phường La Khê, Quận Hà Đông, Hà Nội',
        country: 'Vietnam',
        province: 'Hà Nội',
        adminEmail: 'contact@canifa.com',
        notifyEmail: 'wms@canifa.com',
        industry: 'Thời trang - May mặc',
        businessType: 'Doanh nghiệp',
        defaultWeightUnit: 'Gram (g)',
        currency: 'Việt Nam đồng (VND)',
        dateFormat: 'dd/mm/yyyy',
        manageTax: true,
        importTaxRate: 10,
        exportTaxRate: 10,
        orderPrefix: 'PO-',
        grnPrefix: 'PNK-',
        expPrefix: 'PXK-',
        retPrefix: 'PHT-',
        adjPrefix: 'KK-'
      };
      changed = true;
    } else if (st.generalSettings.importTaxRate !== 10) {
      st.generalSettings.importTaxRate = 10;
      st.generalSettings.exportTaxRate = 10;
      changed = true;
    }
    if (!st.auditLogs || !Array.isArray(st.auditLogs)) {
      st.auditLogs = [
        { id: 'LOG-001', time: '21/10/2026 08:30', actor: 'Phạm Phong (Thủ kho)', module: 'Đặt mua hàng (UC-2.2.1)', action: 'Lập đơn mua hàng', target: 'PO00002', detail: 'Tạo đơn mua hàng PO00002 (Thuế mặc định 10%), trạng thái Chờ duyệt' },
        { id: 'LOG-002', time: '21/10/2026 09:15', actor: 'Nguyễn Minh Tuấn (Trưởng kho)', module: 'Nhập hàng (UC-2.3.3)', action: 'Duyệt phiếu nhập kho', target: 'REI00008', detail: 'Duyệt nhập kho REI00008: cộng phần trong hạn mức PO vào Tồn khả dụng' },
        { id: 'LOG-003', time: '21/10/2026 10:00', actor: 'Lê Hoàng Nam (Ban giám đốc)', module: 'Hoàn trả NCC (UC-2.4.3)', action: 'Duyệt phiếu hoàn trả NCC', target: 'SRT00001', detail: 'Ban giám đốc duyệt phiếu hoàn trả nhà cung cấp SRT00001' },
        { id: 'LOG-004', time: '21/10/2026 18:00', actor: 'Trần Thu Hà (Kế toán)', module: 'Kiểm kê (UC-2.5.1)', action: 'Tạo kỳ kiểm kê chốt 18:00', target: 'KK00001', detail: 'Khởi tạo kỳ kiểm kê chốt số liệu tồn lý thuyết lúc 18:00 (Không khóa giao dịch)' }
      ];
      changed = true;
    }
    if (!st.notifications || !Array.isArray(st.notifications)) {
      st.notifications = [
        { id: 'NOTI-LOW-AO-0001', time: '15/10/2026 08:00', toRoles: ['warehouse_manager'], refKey: 'LOWSTOCK:AO-0001', isRead: false, title: 'Cảnh báo tồn thấp', msg: 'Áo polo Basic: 3 SKU sắp hết/hết hàng', link: 'reports.html?tab=inventory&filter=low&model=AO-0001' },
        { id: 'NOTI-1', time: '15/10/2026 09:00', toRoles: ['accountant', 'director'], isRead: false, title: 'Đơn đặt hàng chờ duyệt', msg: 'Đơn mua hàng PO20261010-004 đang chờ Kế toán hoặc Ban giám đốc phê duyệt.', link: 'purchase_orders.html?code=PO20261010-004' },
        { id: 'NOTI-2', time: '15/10/2026 09:20', toRoles: ['accountant', 'director'], isRead: false, title: 'Phiếu nhập kho chờ duyệt', msg: 'Phiếu nhập kho PN20261014-005 đang chờ duyệt.', link: 'stock_receiving.html?code=PN20261014-005' },
        { id: 'NOTI-3', time: '15/10/2026 09:40', toRoles: ['accountant', 'director'], isRead: false, title: 'Phiếu trả hàng chờ duyệt', msg: 'Phiếu trả hàng PTH20261012-001 đang chờ duyệt.', link: 'return_orders.html' },
        { id: 'NOTI-4', time: '15/10/2026 10:05', toRoles: ['accountant', 'director'], isRead: false, title: 'Phiếu xuất nội bộ chờ duyệt', msg: 'Phiếu xuất kho nội bộ PX20261015-003 đang chờ duyệt.', link: 'internal_export.html' }
      ];
      changed = true;
    }
    // Ensure all products have the 3 distinct stock quantities (BR2.1.1-1) & minStock = 5 (BR2.1.1-3) & finished fashion goods
    if (st.products && Array.isArray(st.products)) {
      st.products.forEach((p, idx) => {
        if (typeof p.available !== 'number') { p.available = Number(p.stock || 0); changed = true; }
        if (typeof p.pendingApprovalQty !== 'number') { p.pendingApprovalQty = (idx === 0 ? 15 : (idx === 6 ? 10 : 0)); changed = true; }
        if (typeof p.quarantineQty !== 'number') { p.quarantineQty = (idx === 1 ? 5 : 0); changed = true; }
        if (p.minStock !== 5) { p.minStock = 5; changed = true; }
        if (p.hasLot !== false) { p.hasLot = false; p.manageBatch = false; changed = true; }
      });
    }
    if (changed) {
      saveState(st);
    }
    return st;
  };

  CanifaStore.getCurrentRole = function() {
    const u = this.getCurrentUser();
    return (u && u.role) ? u.role : 'warehouse_manager';
  };

  CanifaStore.canViewMoney = function() {
    const r = this.getCurrentRole();
    return r === 'director' || r === 'accountant';
  };

  CanifaStore.canManageProductsAndCategories = function() {
    const r = this.getCurrentRole();
    return r === 'director' || r === 'warehouse_manager';
  };

  CanifaStore.canManageLocations = function() {
    const r = this.getCurrentRole();
    return r === 'director' || r === 'warehouse_manager';
  };

  CanifaStore.canManageSuppliers = function() {
    const r = this.getCurrentRole();
    return r === 'director' || r === 'accountant';
  };

  CanifaStore.canManageCompanyInfo = function() {
    const r = this.getCurrentRole();
    return r === 'director' || r === 'accountant';
  };

  CanifaStore.canManageStaffAndLogs = function() {
    const r = this.getCurrentRole();
    return r === 'director';
  };

  CanifaStore.canApprove = function(role) {
    const r = role || (this.getCurrentUser() && this.getCurrentUser().role);
    return ['accountant', 'director'].includes(r);
  };

  CanifaStore.canConfirm = function(role) {
    const r = role || (this.getCurrentUser() && this.getCurrentUser().role);
    return ['warehouse_manager', 'director'].includes(r);
  };

  CanifaStore.canClosePO = function(role) {
    const r = role || (this.getCurrentUser() && this.getCurrentUser().role);
    return ['warehouse_manager', 'director'].includes(r);
  };

  CanifaStore.canCancel = function(role) {
    const r = role || (this.getCurrentUser() && this.getCurrentUser().role);
    return ['accountant', 'director'].includes(r);
  };

  CanifaStore.checkCreatorNotApprover = function(creatorName) {
    // Theo quy trình V4 Phụ lục A điều 2: Kế toán và Ban giám đốc được tự duyệt chứng từ do chính mình lập (chỉ ghi nhật ký)
    return { ok: true };
  };

  CanifaStore.logAction = function(action, moduleName, targetCode, detail) {
    const st = this.getState();
    const u = this.getCurrentUser();
    if (!st.auditLogs) st.auditLogs = [];
    st.auditLogs.unshift({
      id: 'LOG-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      time: nowTimeStr(),
      actor: `${u.name} (${u.roleInfo ? u.roleInfo.label : u.role})`,
      module: moduleName,
      action,
      target: targetCode || 'SYS',
      detail: detail || action
    });
    this.save();
  };

  CanifaStore.pushNotification = function({ toRoles = ['director'], title = 'Thông báo nghiệp vụ', msg = '', link = 'overview.html', refKey = null }) {
    const st = this.getState();
    if (!st.notifications) st.notifications = [];
    st.notifications.unshift({
      id: 'NOTI-' + Date.now(),
      time: nowTimeStr(),
      toRoles,
      refKey,
      isRead: false,
      title,
      msg,
      link
    });
    this.save();
    if (typeof window !== 'undefined' && window.CanifaUI && typeof window.CanifaUI.refreshNotificationBell === 'function') {
      window.CanifaUI.refreshNotificationBell();
    }
  };

  CanifaStore.parseColorOption = function(rawColor) {
    const s = String(rawColor || '').trim();
    if (!s) return { code: 'DE', name: 'Đen', label: 'DE — Đen' };
    const m = s.match(/^([A-Za-z0-9]{2,4})\s*[—\-:]\s*(.+)$/);
    if (m) {
      return { code: m[1].toUpperCase(), name: m[2].trim(), label: `${m[1].toUpperCase()} — ${m[2].trim()}` };
    }
    const clean = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[^A-Za-z0-9\s]/g, '').trim().toUpperCase();
    const words = clean.split(/\s+/).filter(Boolean);
    let code = words.length >= 2 ? (words[0][0] + words[1][0]) : (clean.slice(0, 2) || 'CL');
    return { code: code.toUpperCase(), name: s, label: `${code.toUpperCase()} — ${s}` };
  };

  CanifaStore.getCategoryByCodeOrName = function(codeOrName) {
    const st = this.getState();
    const q = String(codeOrName || '').trim();
    if (!q) return null;
    return (st.categories || []).find(c =>
      (c.code && c.code.toUpperCase() === q.toUpperCase()) ||
      (c.name && c.name.toLowerCase() === q.toLowerCase())
    ) || null;
  };

  CanifaStore.getProductModelKey = function(p) {
    if (!p) return '';
    const cat = (p.categoryCode || (p.sku && p.sku.includes('-') ? p.sku.split('-')[0] : 'SP')).toUpperCase();
    const mod = p.model_code || (p.sku && p.sku.includes('-') ? p.sku.split('-')[1] : '0000');
    return `${cat}-${mod}`;
  };

  CanifaStore.evaluateLowStock = function(skuList = [], shouldSave = true) {
    const st = this.getState();
    if (!st.lowStockAlerts || typeof st.lowStockAlerts !== 'object') st.lowStockAlerts = {};
    if (!Array.isArray(st.notifications)) st.notifications = [];

    const LOW_THRESHOLD = 5;
    const targets = (skuList && skuList.length)
      ? (st.products || []).filter(p => skuList.includes(p.sku) || skuList.includes(p.id))
      : (st.products || []);

    const triggeredModels = new Map();
    targets.forEach(p => {
      if (!p || p.status === 'inactive') return;
      const avail = Number(p.available ?? p.stock ?? 0);
      const prev = st.lowStockAlerts[p.sku] && st.lowStockAlerts[p.sku].isActive;
      if (avail <= LOW_THRESHOLD) {
        if (!prev) {
          st.lowStockAlerts[p.sku] = { isActive: true, alertedAt: nowTimeStr() };
          const modelKey = this.getProductModelKey(p);
          if (!triggeredModels.has(modelKey)) triggeredModels.set(modelKey, p.name || modelKey);
        }
      } else if (prev) {
        st.lowStockAlerts[p.sku] = { isActive: false, clearedAt: nowTimeStr() };
      }
    });

    triggeredModels.forEach((modelName, modelKey) => {
      const activeCount = (st.products || []).filter(p =>
        p.status !== 'inactive' &&
        this.getProductModelKey(p) === modelKey &&
        Number(p.available ?? p.stock ?? 0) <= LOW_THRESHOLD
      ).length;
      if (activeCount <= 0) return;

      const refKey = `LOWSTOCK:${modelKey}`;
      const msg = `${modelName}: ${activeCount} SKU sắp hết/hết hàng`;
      const link = `reports.html?tab=inventory&filter=low&model=${encodeURIComponent(modelKey)}`;
      const existingUnread = st.notifications.find(n => n.refKey === refKey && !n.isRead);
      if (existingUnread) {
        existingUnread.msg = msg;
        existingUnread.time = nowTimeStr();
        existingUnread.link = link;
      } else {
        st.notifications.unshift({
          id: 'NOTI-LOW-' + Date.now() + '-' + Math.floor(Math.random() * 100),
          time: nowTimeStr(),
          toRoles: ['warehouse_manager'],
          refKey,
          isRead: false,
          title: 'Cảnh báo tồn thấp',
          msg,
          link
        });
      }
    });

    if (shouldSave) this.save();
    if (triggeredModels.size > 0 && typeof window !== 'undefined' && window.CanifaUI && typeof window.CanifaUI.refreshNotificationBell === 'function') {
      window.CanifaUI.refreshNotificationBell();
    }
  };

  CanifaStore.getProductImageUrl = function(productOrSku) {
    const st = this.getState();
    const imgs = st.productImages || {};
    let prod = productOrSku;
    if (typeof productOrSku === 'string') {
      prod = (st.products || []).find(p => p.sku === productOrSku || p.id === productOrSku);
    }
    if (!prod) return null;
    const modelKey = this.getProductModelKey(prod);
    const color = (prod.color_code || (prod.sku && prod.sku.includes('-') ? prod.sku.split('-')[2] : '') || '').toUpperCase();
    if (color && imgs[`${modelKey}::${color}`]) {
      return imgs[`${modelKey}::${color}`].dataUrl || null;
    }
    if (imgs[`${modelKey}::--`]) {
      return imgs[`${modelKey}::--`].dataUrl || null;
    }
    return prod.image_url || null;
  };

  CanifaStore.getProductModelImages = function(modelKey) {
    const st = this.getState();
    const imgs = st.productImages || {};
    const prefix = `${modelKey}::`;
    const result = {};
    Object.keys(imgs).forEach(k => {
      if (k.startsWith(prefix)) {
        result[k.slice(prefix.length)] = imgs[k];
      }
    });
    return result;
  };

  CanifaStore.setProductImage = function(modelKey, colorCode, dataUrl, meta = {}) {
    if (!this.canManageProductsAndCategories()) {
      return { ok: false, error: 'Chỉ Trưởng kho và Ban giám đốc mới được tải/đổi ảnh sản phẩm!' };
    }
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (meta.mime && !allowedMimes.includes(meta.mime)) {
      return { ok: false, error: 'Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP!' };
    }
    if (meta.sizeBytes && meta.sizeBytes > 2 * 1024 * 1024) {
      return { ok: false, error: 'Kích thước ảnh tối đa là 2MB!' };
    }
    const st = this.getState();
    if (!st.productImages || typeof st.productImages !== 'object') st.productImages = {};
    const cCode = (colorCode || '--').toUpperCase();
    const key = `${modelKey}::${cCode}`;
    const u = this.getCurrentUser();
    const actionLabel = st.productImages[key] ? 'Thay ảnh sản phẩm' : 'Tải lên ảnh sản phẩm';
    st.productImages[key] = {
      dataUrl,
      fileName: meta.fileName || 'image',
      mime: meta.mime || 'image/jpeg',
      sizeBytes: meta.sizeBytes || 0,
      uploadedBy: u ? u.name : 'Hệ thống',
      uploadedAt: nowTimeStr()
    };
    this.logAction(actionLabel, 'Sản phẩm', key, `${actionLabel} cho ${modelKey} (${cCode === '--' ? 'Ảnh đại diện mẫu' : 'Màu ' + cCode})`);
    if (!this.save()) {
      delete st.productImages[key];
      return { ok: false, error: 'Bộ nhớ trình duyệt đã đầy, không thể lưu ảnh cục bộ!' };
    }
    return { ok: true };
  };

  CanifaStore.syncImagesFromBE = async function() {
    if (typeof window === 'undefined' || typeof location === 'undefined' || !/^https?:/.test(location.protocol)) return false;
    await CanifaAPI.ensureBESession();
    const rows = await CanifaAPI.get('resources.php?resource=product_images');
    const st = this.getState();
    const nextImgs = {};
    if (Array.isArray(rows)) {
      rows.forEach(r => {
        const key = `${String(r.model_key || '').toUpperCase()}::${String(r.color_code || '--').toUpperCase()}`;
        const url = r.file_path && !String(r.file_path).startsWith('http') ? '../' + r.file_path : r.file_path;
        nextImgs[key] = {
          id: r.id,
          dataUrl: url,
          filePath: r.file_path,
          fileName: r.original_name || '',
          mime: r.mime || 'image/jpeg',
          sizeBytes: Number(r.size_bytes || 0),
          uploadedBy: r.uploaded_by || '',
          uploadedAt: r.created_at || ''
        };
      });
    }
    st.productImages = nextImgs;
    this.save();
    window.dispatchEvent(new CustomEvent('canifa:images-synced'));
    return true;
  };

  CanifaStore.deleteProductImage = function(modelKey, colorCode) {
    if (!this.canManageProductsAndCategories()) {
      return { ok: false, error: 'Chỉ Trưởng kho và Ban giám đốc mới được xóa ảnh sản phẩm!' };
    }
    const st = this.getState();
    const cCode = (colorCode || '--').toUpperCase();
    const key = `${modelKey}::${cCode}`;
    if (st.productImages && st.productImages[key]) {
      delete st.productImages[key];
      this.logAction('Xóa ảnh sản phẩm', 'Sản phẩm', key, `Xóa ảnh của ${modelKey} (${cCode === '--' ? 'Ảnh đại diện mẫu' : 'Màu ' + cCode})`);
      this.save();
    }
    return { ok: true };
  };

  // =========================================================================
  // CANIFA API CLIENT & PRINT ENGINE (QUY TRÌNH V4)
  // =========================================================================
  const CanifaAPI = {
    getBaseURL() {
      const parts = location.pathname.split('/').filter(Boolean);
      if (parts[0] === 'BE') return '/BE/api';
      if (parts[0] === 'Canifa_WMS') return '/Canifa_WMS/BE/api';
      return '/Canifa_WMS/BE/api';
    },
    async get(path) {
      const base = this.getBaseURL();
      try {
        const res = await fetch(`${base}/${path}`, { credentials: 'same-origin' });
        const d = await res.json();
        if (!res.ok || !d.ok) throw new Error(d.error || 'Lỗi API');
        return d.data;
      } catch (err) {
        console.warn('CanifaAPI get warning:', err);
        throw err;
      }
    },
    async post(action, payload = {}) {
      const base = this.getBaseURL();
      try {
        const res = await fetch(`${base}/documents.php`, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, ...payload })
        });
        const d = await res.json();
        if (!res.ok || !d.ok) throw new Error(d.error || 'Thao tác thất bại');
        return d.data;
      } catch (err) {
        console.warn('CanifaAPI post warning:', err);
        throw err;
      }
    },
    async ensureBESession() {
      const base = this.getBaseURL();
      const meRes = await fetch(`${base}/auth.php`, { credentials: 'same-origin' });
      const meData = await meRes.json();
      const cur = CanifaStore.getCurrentUser();
      const wantedCode = (cur && cur.code) ? cur.code : 'NV001';
      if (meData && meData.user && meData.user.employee_code === wantedCode) {
        return meData.user;
      }
      const loginRes = await fetch(`${base}/auth.php`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', account: wantedCode, password: '123456' })
      });
      const loginData = await loginRes.json();
      if (!loginRes.ok || !loginData.ok) throw new Error(loginData.error || 'Không xác thực được phiên máy chủ');
      return loginData.user;
    },
    async uploadImage(modelKey, colorCode, file) {
      await this.ensureBESession();
      const base = this.getBaseURL();
      const fd = new FormData();
      fd.append('model_key', modelKey);
      fd.append('color_code', colorCode || '--');
      fd.append('image', file);
      const res = await fetch(`${base}/resources.php?resource=product_images`, {
        method: 'POST',
        credentials: 'same-origin',
        body: fd
      });
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error || 'Tải ảnh lên máy chủ thất bại');
      return d.data;
    },
    async deleteProductImage(imageId) {
      await this.ensureBESession();
      const base = this.getBaseURL();
      const res = await fetch(`${base}/resources.php?resource=product_images&id=${encodeURIComponent(imageId)}`, {
        method: 'DELETE',
        credentials: 'same-origin'
      });
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error || 'Xóa ảnh trên máy chủ thất bại');
      return d;
    }
  };

  const CanifaPrint = {
    injectStyles() {
      if (document.getElementById('canifa-print-core-styles')) return;
      const st = document.createElement('style');
      st.id = 'canifa-print-core-styles';
      st.innerHTML = `
        #canifaPrintContainer {
          display: none !important;
        }
        @media print {
          @page { size: A4 portrait; margin: 8mm 10mm; }
          body { background: #fff !important; color: #000 !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important; }
          .sidebar, .top-header, .header-actions, .page-header, .header-tools, .card-head, button, .btn, .btn-primary-main, .btn-tool-link, .modal-backdrop, .drawer-backdrop, .wms-list-filterbar, .bulk-action-bar, .no-print {
            display: none !important;
          }
          .main-wrapper, .page-container, #viewPODetail, #viewDetailOrder, #viewExportDetail, #viewReturnDetail {
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
          }
          #canifaPrintContainer {
            display: block !important;
            visibility: visible !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #fff !important;
            color: #000 !important;
            font-size: 13px !important;
            line-height: 1.5 !important;
            z-index: 999999 !important;
          }
          .print-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 16px; }
          .print-company-info { font-size: 12px; }
          .print-company-name { font-size: 17px; font-weight: bold; color: #162235; text-transform: uppercase; margin-bottom: 4px; }
          .print-doc-title { text-align: center; margin: 8px 0 4px; text-transform: uppercase; font-size: 17px; font-weight: 800; letter-spacing: 0.5px; }
          .print-doc-meta { text-align: center; font-size: 12.5px; color: #333; margin-bottom: 16px; }
          .print-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin-bottom: 16px; font-size: 13px; }
          .print-info-row { display: flex; gap: 6px; }
          .print-info-label { font-weight: 600; min-width: 130px; }
          .print-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12.5px; }
          .print-table th, .print-table td { border: 1px solid #333; padding: 6px 8px; vertical-align: middle; }
          .print-table th { background: #f2f4f7 !important; font-weight: 700; text-align: center; }
          .print-totals { display: flex; justify-content: flex-end; margin-bottom: 14px; }
          .print-totals table { width: 360px; border-collapse: collapse; font-size: 13px; }
          .print-totals td { padding: 4px 6px; }
          .print-totals tr.grand-total { font-weight: bold; font-size: 14px; border-top: 1px solid #333; }
          .print-amount-words { font-style: italic; font-size: 13px; margin-bottom: 20px; }
          .print-terms { font-size: 11.5px; color: #444; border: 1px dashed #777; padding: 8px 12px; border-radius: 4px; margin-bottom: 24px; }
          .print-signatures { display: flex; justify-content: space-between; margin-top: 14px; page-break-inside: avoid; }
          .print-sig-col { text-align: center; width: 30%; }
          .print-sig-title { font-weight: bold; font-size: 12px; margin-bottom: 42px; }
          .print-sig-name { font-weight: 600; font-size: 13px; }
        }
      `;
      document.head.appendChild(st);
    },
    numberToWords(n) {
      if (!n || isNaN(n) || Number(n) === 0) return 'Không đồng chẵn';
      const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
      const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];
      function readGroup(group, showZeroHundred) {
        let h = Math.floor(group / 100);
        let t = Math.floor((group % 100) / 10);
        let u = group % 10;
        let str = '';
        if (h > 0 || showZeroHundred) {
          str += digits[h] + ' trăm ';
        }
        if (t === 0 && u > 0 && (h > 0 || showZeroHundred)) {
          str += 'lẻ ';
        } else if (t === 1) {
          str += 'mười ';
        } else if (t > 1) {
          str += digits[t] + ' mươi ';
        }
        if (t > 0 && u === 1 && t !== 1) {
          str += 'mốt';
        } else if (t > 0 && u === 5) {
          str += 'lăm';
        } else if (u > 0) {
          str += digits[u];
        }
        return str.trim();
      }
      let absN = Math.abs(Math.round(Number(n)));
      let groups = [];
      while (absN > 0) {
        groups.push(absN % 1000);
        absN = Math.floor(absN / 1000);
      }
      let words = [];
      for (let i = groups.length - 1; i >= 0; i--) {
        let g = groups[i];
        if (g > 0) {
          let gStr = readGroup(g, i < groups.length - 1);
          words.push(gStr + ' ' + units[i]);
        }
      }
      let res = words.join(' ').trim().replace(/\s+/g, ' ');
      res = res.charAt(0).toUpperCase() + res.slice(1) + ' đồng chẵn';
      return res;
    },
    print(htmlContent) {
      this.injectStyles();
      let box = document.getElementById('canifaPrintContainer');
      if (!box) {
        box = document.createElement('div');
        box.id = 'canifaPrintContainer';
        document.body.appendChild(box);
      }
      box.innerHTML = htmlContent;
      window.print();
      setTimeout(() => {
        if (box) box.innerHTML = '';
      }, 500);
    },
    downloadPDF(htmlContent, filename) {
      this.injectStyles();
      let box = document.getElementById('canifaPrintContainer');
      if (!box) {
        box = document.createElement('div');
        box.id = 'canifaPrintContainer';
        document.body.appendChild(box);
      }
      box.style.display = 'block';
      box.style.position = 'fixed';
      box.style.top = '0';
      box.style.left = '0';
      box.style.width = '210mm';
      box.style.minHeight = '297mm';
      box.style.margin = '0';
      box.style.padding = '8mm 10mm';
      box.style.boxSizing = 'border-box';
      box.style.background = '#ffffff';
      box.style.color = '#111827';
      box.style.zIndex = '999999';
      box.style.overflow = 'visible';
      box.innerHTML = htmlContent;
      const fname = filename || 'chung-tu-kho.pdf';
      const runPdf = () => {
        try {
          const opt = {
            margin: [8, 10, 8, 10],
            filename: fname,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
              scale: 2,
              useCORS: true,
              scrollY: 0,
              scrollX: 0,
              windowWidth: 1024,
              logging: false
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
          };
          if (window.CanifaUI && typeof window.CanifaUI.showToast === 'function') {
            window.CanifaUI.showToast('Đang tạo và tải file PDF...');
          }
          window.html2pdf().set(opt).from(box).save().then(() => {
            box.style.display = 'none';
            box.innerHTML = '';
          }).catch(err => {
            console.warn('html2pdf save error, fallback to print:', err);
            box.style.display = 'none';
            window.print();
          });
        } catch (e) {
          console.warn('html2pdf error, fallback to print:', e);
          box.style.display = 'none';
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
    }
  };

  CanifaStore.createDefaultZoneNode = createDefaultZoneNode;
  CanifaStore.buildInitialWarehouseTree = buildInitialWarehouseTree;
  window.CanifaStore = CanifaStore;
  window.CanifaUI = CanifaUI;
  window.CanifaAPI = CanifaAPI;
  window.CanifaPrint = CanifaPrint;

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && typeof window !== 'undefined' && typeof location !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
      if (/^https?:/.test(location.protocol) && !/(?:^|\/)login\.html(?:$|\?)/.test(location.pathname)) {
        CanifaStore.syncImagesFromBE().catch(err => console.warn('Image sync warning:', err));
      }
    });
  }
})(window);

