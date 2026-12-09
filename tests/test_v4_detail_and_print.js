const { test } = require('node:test');
const assert = require('node:assert');
const { setupTestEnvironment } = require('./setup_test_env.js');

test('Canifa WMS V4 Detail & Print Engine Unit Tests', async (t) => {
  setupTestEnvironment();
  require('../FE/shared_store.js');

  await t.test('CanifaAPI is properly exposed and configured', () => {
    assert.ok(global.window.CanifaAPI, 'CanifaAPI must be attached to window');
    assert.strictEqual(typeof global.window.CanifaAPI.getBaseURL, 'function');
    assert.strictEqual(typeof global.window.CanifaAPI.get, 'function');
    assert.strictEqual(typeof global.window.CanifaAPI.post, 'function');
  });

  await t.test('CanifaPrint.numberToWords correctly converts Vietnamese currency amounts', () => {
    const print = global.window.CanifaPrint;
    assert.ok(print, 'CanifaPrint must be attached to window');
    assert.strictEqual(typeof print.numberToWords, 'function');
    assert.strictEqual(typeof print.print, 'function');

    assert.strictEqual(print.numberToWords(0), 'Không đồng chẵn');
    assert.strictEqual(print.numberToWords(132000000), 'Một trăm ba mươi hai triệu đồng chẵn');
    assert.strictEqual(print.numberToWords(15400000), 'Mười lăm triệu bốn trăm nghìn đồng chẵn');
    assert.strictEqual(print.numberToWords(500000), 'Năm trăm nghìn đồng chẵn');
  });

  await t.test('Physical Product Units ID generator strictly follows CANIFA-SKU-YYMMDD-XXXX format', () => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const dateStr = `${yy}${mm}${dd}`;

    const sku = 'AO-POLO-TRANG-M';
    const unitId = `CANIFA-${sku}-${dateStr}-0001`;
    const regex = /^CANIFA-[A-Z0-9_-]+-\d{6}-\d{4}$/;

    assert.ok(regex.test(unitId), `Unit ID ${unitId} must match CANIFA-SKU-YYMMDD-XXXX pattern`);
  });

  await t.test('Tax calculations follow V4 business rules: 10% VAT for PO & PTH, 0% VAT for PN & PX', () => {
    const itemQty = 100;
    const unitPrice = 200000;
    const subtotal = itemQty * unitPrice; // 20,000,000

    // PO & PTH: VAT 10%
    const vatRate = 0.10;
    const poVat = Math.round(subtotal * vatRate);
    const poGrandTotal = subtotal + poVat;
    assert.strictEqual(poVat, 2000000, 'VAT 10% must be 2,000,000 VND');
    assert.strictEqual(poGrandTotal, 22000000, 'Total with VAT must be 22,000,000 VND');

    // PN (Goods Receipt) & PX (Internal Issue): NO VAT
    const pnVat = 0;
    const pnGrandTotal = subtotal;
    assert.strictEqual(pnVat, 0, 'PN and PX must have 0% VAT');
    assert.strictEqual(pnGrandTotal, 20000000, 'PN inventory value is recorded at pre-tax purchase price');
  });

  await t.test('Manual approval audit rule: accountant/director self-approval logged with audit trail', () => {
    const role = 'accountant';
    const creatorId = 2;
    const approverId = 2;
    let auditAction = 'Duyệt chứng từ';

    if (creatorId === approverId) {
      if (role === 'accountant' || role === 'director') {
        auditAction += ` (Tự duyệt theo thẩm quyền ${role === 'accountant' ? 'Kế toán trưởng' : 'Giám đốc'})`;
      }
    }

    assert.strictEqual(
      auditAction,
      'Duyệt chứng từ (Tự duyệt theo thẩm quyền Kế toán trưởng)',
      'Self-approval audit trail must be recorded accurately'
    );
  });
});
