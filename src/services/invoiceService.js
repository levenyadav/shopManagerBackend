const puppeteer = require('puppeteer');
const { PDF_ENGINE } = require('../config/environment');

const buildHtml = (vm) => {
  const brandColor = vm.brandColor || '#111827';
  const theme = vm.theme || 'light';
  const currencyMap = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' };
  const currency = currencyMap[(vm.currencyCode || 'INR')] || '₹';
  const rows = vm.order.items.map(i => {
    const j = i.jewelry || {};
    const bmeta = i.size || i.measurements || i.specialInstructions
      ? `<div>${i.size ? `Size: ${i.size}` : ''}</div>${i.measurements ? `<div>Measurements: ${typeof i.measurements === 'string' ? i.measurements : ''}</div>` : ''}${i.specialInstructions ? `<div>Notes: ${i.specialInstructions}</div>` : ''}`
      : '';
    const jmeta = vm.storeType === 'jewelry'
      ? `<div>Metal: ${j.metalType || ''} ${j.purity || ''}</div>${typeof j.grossWeight === 'number' || typeof j.netWeight === 'number' || typeof j.stoneWeight === 'number' ? `<div>Weights: ${j.grossWeight || 0}g gross • ${j.netWeight || 0}g net • ${j.stoneWeight || 0}ct stone</div>` : ''}${typeof j.makingCost === 'number' || typeof j.stoneCost === 'number' || typeof j.wastageCharges === 'number' ? `<div>Costs: ₹${(j.makingCost || 0).toFixed(2)} making • ₹${(j.stoneCost || 0).toFixed(2)} stone • ₹${(j.wastageCharges || 0).toFixed(2)} wastage</div>` : ''}`
      : bmeta;
    return `<tr><td>${i.name}</td><td style="text-align:center">${i.quantity}</td><td>${jmeta}</td><td style="text-align:right">${currency} ${Number(i.price || 0).toFixed(2)}</td></tr>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Invoice</title><style>
  body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial;font-size:12px;color:${theme==='dark'?'#e5e7eb':'#111827'};background:${theme==='dark'?'#111827':'#ffffff'};margin:0}
  .container{padding:24px}
  .header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px}
  .brand{font-size:20px;font-weight:700;color:${brandColor}}
  .muted{color:#6b7280}
  .section{margin-top:16px}
  table{width:100%;border-collapse:collapse;margin-top:8px}
  th,td{border-bottom:1px solid ${theme==='dark'?'#374151':'#e5e7eb'};padding:8px}
  th{background:${theme==='dark'?'#1f2937':'#f9fafb'};text-align:left;color:${theme==='dark'?'#e5e7eb':'#111827'}}
  .totals{margin-top:12px}
  .totals div{display:flex;justify-content:flex-end;gap:24px;margin-top:4px}
  .footer{margin-top:24px;font-size:11px;color:#6b7280}
  .payments{margin-top:12px}
  .payments table{width:100%;border-collapse:collapse;margin-top:8px}
  .payments th, .payments td{border-bottom:1px solid #e5e7eb;padding:8px}
  .payments th{background:#f9fafb;text-align:left}
  </style></head><body><div class="container">
  <div class="header"><div>${vm.logoUrl ? `<img src="${vm.logoUrl}" alt="Logo" style="max-height:48px;margin-bottom:6px"/>` : ''}<div class="brand">${vm.shop.name}</div><div class="muted">${(vm.contact?.phone || vm.shop.phone) || ''}</div><div class="muted">${(vm.contact?.address?.street || vm.shop.address?.street || '')} ${(vm.contact?.address?.city || vm.shop.address?.city || '')}</div></div><div style="text-align:right"><div class="muted">Invoice</div><div>#${vm.invoiceNumber}</div><div class="muted">${new Date(vm.payment.date).toLocaleString()}</div></div></div>
  <div class="section"><div class="muted">Billed to</div><div>${vm.customer.name}</div><div class="muted">${vm.customer.phone || ''}</div><div class="muted">${vm.customer.address?.street || ''} ${vm.customer.address?.city || ''}</div></div>
  <div class="section"><div class="muted">Order</div><div>${vm.order.orderNumber}</div><table><thead><tr><th>Item</th><th style="text-align:center">Qty</th><th>Details</th><th style="text-align:right">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="totals">
    ${vm.order.packaging?.amount ? `<div><div class="muted">Packaging</div><div>${vm.order.packaging.amount.toFixed(2)}</div></div>` : ''}
    <div><div class="muted">Total</div><div>${currency} ${vm.order.totalAmount.toFixed(2)}</div></div>
    <div><div class="muted">Paid</div><div>${currency} ${Number((vm.totalPaidSoFar ?? vm.order.paidAmount) || 0).toFixed(2)}</div></div>
    <div><div class="muted">Balance</div><div>${currency} ${vm.order.balanceAmount.toFixed(2)}</div></div>
  </div>
  <div class="section payments"><div class="muted">Payments</div>
    <table><thead><tr><th>Date</th><th>Type</th><th>Method</th><th style="text-align:right">Amount</th></tr></thead><tbody>
      ${(vm.paymentsHistory || []).map(p => `<tr><td>${new Date(p.createdAt).toLocaleString()}</td><td>${p.type}</td><td>${String(p.method).toUpperCase()}</td><td style="text-align:right">${currency} ${Number(p.amount || 0).toFixed(2)}</td></tr>`).join('')}
    </tbody></table>
    <div style="text-align:right;margin-top:8px"><strong>Total Paid:</strong> ${currency} ${Number((vm.totalPaidSoFar ?? vm.order.paidAmount) || 0).toFixed(2)}</div>
  </div>
  ${vm.showCertification ? `<div class="section"><div class="muted">Certification</div><div>Certification details included.</div></div>` : ''}
  <div class="footer">${vm.invoiceFooter || 'Thank you for your business.'}</div>
  </div></body></html>`;
};

const renderPdf = async (html, vm) => {
  if (PDF_ENGINE === 'puppeteer') {
    const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' } });
    await browser.close();
    return pdf;
  }
  const PDFDocument = require('pdfkit');
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  const chunks = [];
  doc.on('data', (d) => chunks.push(d));
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));

  doc.fontSize(20).fillColor(vm.brandColor || '#111827').text(vm.shop.name);
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#333').text((vm.contact?.phone || vm.shop.phone) || '');
  const addr = `${(vm.contact?.address?.street || vm.shop.address?.street || '')} ${(vm.contact?.address?.city || vm.shop.address?.city || '')}`.trim();
  if (addr) doc.text(addr);
  doc.moveDown(1);

  doc.fontSize(12).fillColor('#000').text(`Invoice ${vm.invoiceNumber}`);
  doc.fontSize(10).fillColor('#666').text(new Date(vm.payment.date).toLocaleString());
  doc.moveDown(1);

  doc.fontSize(12).fillColor('#000').text('Billed to');
  doc.fontSize(10).fillColor('#333').text(vm.customer.name);
  if (vm.customer.phone) doc.text(vm.customer.phone);
  const caddr = `${vm.customer.address?.street || ''} ${vm.customer.address?.city || ''}`.trim();
  if (caddr) doc.text(caddr);
  doc.moveDown(1);

  doc.fontSize(12).fillColor('#000').text(`Order ${vm.order.orderNumber}`);
  doc.moveDown(0.5);
  doc.fontSize(10);
  const symbol = ({ INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' }[(vm.currencyCode || 'INR')] || '₹');
  vm.order.items.forEach((i) => {
    const j = i.jewelry || {};
    const head = vm.storeType === 'jewelry' ? ` • ${j.metalType || ''} ${j.purity || ''}` : '';
    doc.text(`${i.name} x${i.quantity}${head}`, { continued: false });
    if (vm.storeType === 'jewelry') {
      const weights = `Weights: ${j.grossWeight || 0}g gross • ${j.netWeight || 0}g net • ${j.stoneWeight || 0}ct stone`;
      doc.text(weights);
      const costs = `Costs: ₹${Number(j.makingCost || 0).toFixed(2)} making • ₹${Number(j.stoneCost || 0).toFixed(2)} stone • ₹${Number(j.wastageCharges || 0).toFixed(2)} wastage`;
      doc.text(costs);
    } else {
      if (i.size) doc.text(`Size: ${i.size}`);
      if (i.measurements) doc.text(`Measurements: ${typeof i.measurements === 'string' ? i.measurements : ''}`);
      if (i.specialInstructions) doc.text(`Notes: ${i.specialInstructions}`);
    }
    doc.text(`Amount: ${symbol} ${Number(i.price || 0).toFixed(2)}`);
  });
  doc.moveDown(0.5);
  if (vm.order.packaging?.amount) doc.text(`Packaging: ${symbol} ${vm.order.packaging.amount.toFixed(2)}`);
  doc.text(`Total: ${symbol} ${vm.order.totalAmount.toFixed(2)}`);
  doc.text(`Paid: ${symbol} ${Number((vm.totalPaidSoFar ?? vm.order.paidAmount) || 0).toFixed(2)}`);
  doc.text(`Balance: ${symbol} ${vm.order.balanceAmount.toFixed(2)}`);
  doc.moveDown(1);

  doc.fontSize(11).fillColor('#000').text('Payments');
  doc.fontSize(10).fillColor('#333');
  (vm.paymentsHistory || []).forEach((p) => {
    doc.text(`${new Date(p.createdAt).toLocaleString()} • ${String(p.type)} • ${String(p.method).toUpperCase()} • ${symbol}${Number(p.amount || 0).toFixed(2)}${p.receiptNumber ? ` • ${p.receiptNumber}` : ''}`);
  });
  doc.text(`Total Paid: ${symbol}${Number((vm.totalPaidSoFar ?? vm.order.paidAmount) || 0).toFixed(2)}`);
  if (vm.showCertification) {
    doc.moveDown(0.5);
    doc.text('Certification: Included');
  }
  doc.moveDown(1);

  if (vm.invoiceFooter) {
    doc.fontSize(9).fillColor('#666').text(vm.invoiceFooter);
  }

  doc.end();
  return done;
};

module.exports = { buildHtml, renderPdf };
