const multer = require('multer');
const { csvToRows } = require('../services/importService');
const Customer = require('../models/Customer');
const BoutiqueProduct = require('../models/Product');
const JewelryProduct = require('../storeTypes/jewelry/models/JewelryProduct');
const BoutiqueOrder = require('../models/Order');
const JewelryOrder = require('../storeTypes/jewelry/models/JewelryOrder');
const Payment = require('../models/Payment');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const importCustomers = [upload.single('file'), async (req, res, next) => {
  try {
    const { dryRun, upsert } = req.query;
    const contentType = req.headers['content-type'] || '';
    let rows = [];
    if (contentType.includes('application/json')) {
      rows = Array.isArray(req.body) ? req.body : [];
    } else {
      const text = req.file?.buffer?.toString('utf8') || '';
      rows = csvToRows(text);
    }
    let inserted = 0, updated = 0, failed = [];
    for (const r of rows) {
      try {
        const phone = r.phone || r.Phone;
        if (!phone) throw new Error('phone required');
        if (dryRun === 'true') continue;
        const existing = upsert === 'true' ? await Customer.findOne({ shopId: req.shopId, phone }) : null;
        if (existing) {
          existing.name = r.name || existing.name;
          existing.email = r.email || existing.email;
          await existing.save();
          updated++;
        } else {
          await Customer.create({ shopId: req.shopId, name: r.name || 'Unknown', phone, email: r.email || '' });
          inserted++;
        }
      } catch (e) {
        failed.push({ row: r, error: e.message });
      }
    }
    res.json({ success: true, message: 'Customers import processed', data: { processed: rows.length, inserted, updated, failed } });
  } catch (err) { next(err); }
}];

const importProducts = [upload.single('file'), async (req, res, next) => {
  try {
    const { dryRun, upsert } = req.query;
    const contentType = req.headers['content-type'] || '';
    let rows = [];
    if (contentType.includes('application/json')) {
      rows = Array.isArray(req.body) ? req.body : [];
    } else {
      const text = req.file?.buffer?.toString('utf8') || '';
      rows = csvToRows(text);
    }
    const ProductModel = req.shop?.storeType === 'jewelry' ? JewelryProduct : BoutiqueProduct;
    let inserted = 0, updated = 0, failed = [];
    for (const r of rows) {
      try {
        const code = r.code || r.Code;
        if (!code) throw new Error('code required');
        if (dryRun === 'true') continue;
        const existing = upsert === 'true' ? await ProductModel.findOne({ shopId: req.shopId, code }) : null;
        const base = { shopId: req.shopId, code, name: r.name || '', type: r.type || (req.shop?.storeType === 'jewelry' ? 'gold' : 'fabric'), costPrice: Number(r.costPrice || 0), sellingPrice: Number(r.sellingPrice || 0) };
        if (existing) { await ProductModel.updateOne({ _id: existing._id }, base); updated++; }
        else { await ProductModel.create(base); inserted++; }
      } catch (e) { failed.push({ row: r, error: e.message }); }
    }
    res.json({ success: true, message: 'Products import processed', data: { processed: rows.length, inserted, updated, failed } });
  } catch (err) { next(err); }
}];

const importOrdersJSON = async (req, res, next) => {
  try {
    const rows = Array.isArray(req.body) ? req.body : [];
    const OrderModel = req.shop?.storeType === 'jewelry' ? JewelryOrder : BoutiqueOrder;
    let inserted = 0, failed = [];
    for (const r of rows) {
      try {
        await OrderModel.create({ ...r, shopId: req.shopId });
        inserted++;
      } catch (e) { failed.push({ row: r, error: e.message }); }
    }
    res.json({ success: true, message: 'Orders import processed', data: { processed: rows.length, inserted, failed } });
  } catch (err) { next(err); }
};

const importPaymentsJSON = async (req, res, next) => {
  try {
    const rows = Array.isArray(req.body) ? req.body : [];
    let inserted = 0, failed = [];
    for (const r of rows) {
      try {
        await Payment.create({ ...r, shopId: req.shopId });
        inserted++;
      } catch (e) { failed.push({ row: r, error: e.message }); }
    }
    res.json({ success: true, message: 'Payments import processed', data: { processed: rows.length, inserted, failed } });
  } catch (err) { next(err); }
};

module.exports = { importCustomers, importProducts, importOrdersJSON, importPaymentsJSON };

