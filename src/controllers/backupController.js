const Shop = require('../models/Shop');
const User = require('../models/User');
const Customer = require('../models/Customer');
const BoutiqueProduct = require('../models/Product');
const JewelryProduct = require('../storeTypes/jewelry/models/JewelryProduct');
const BoutiqueOrder = require('../models/Order');
const JewelryOrder = require('../storeTypes/jewelry/models/JewelryOrder');
const Payment = require('../models/Payment');
const MetalRate = require('../storeTypes/jewelry/models/MetalRate');

const backupShopData = async (req, res, next) => {
  try {
    const OrderModel = req.shop?.storeType === 'jewelry' ? JewelryOrder : BoutiqueOrder;
    const ProductModel = req.shop?.storeType === 'jewelry' ? JewelryProduct : BoutiqueProduct;
    const data = {};
    data.shop = await Shop.findById(req.shopId).lean();
    data.users = await User.find({ shopId: req.shopId }).lean();
    data.customers = await Customer.find({ shopId: req.shopId }).lean();
    data.products = await ProductModel.find({ shopId: req.shopId }).lean();
    data.orders = await OrderModel.find({ shopId: req.shopId }).lean();
    data.payments = await Payment.find({ shopId: req.shopId }).lean();
    data.metalRates = req.shop?.storeType === 'jewelry' ? await MetalRate.find({ shopId: req.shopId }).lean() : [];
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="backup.json"');
    res.send(JSON.stringify(data));
  } catch (err) { next(err); }
};

const restoreShopData = async (req, res, next) => {
  try {
    const { dryRun } = req.query;
    const body = req.body || {};
    const OrderModel = req.shop?.storeType === 'jewelry' ? JewelryOrder : BoutiqueOrder;
    const ProductModel = req.shop?.storeType === 'jewelry' ? JewelryProduct : BoutiqueProduct;
    let inserted = 0, updated = 0, failed = [];
    const upsertMany = async (Model, arr, key) => {
      for (const doc of arr || []) {
        try {
          const filter = { shopId: req.shopId, ...(key ? { [key]: doc[key] } : {}) };
          if (dryRun === 'true') continue;
          const existing = key ? await Model.findOne(filter) : null;
          if (existing) { await Model.updateOne({ _id: existing._id }, { ...doc, shopId: req.shopId }); updated++; }
          else { await Model.create({ ...doc, shopId: req.shopId }); inserted++; }
        } catch (e) { failed.push({ key, error: e.message }); }
      }
    };
    await upsertMany(ProductModel, body.products, 'code');
    await upsertMany(Customer, body.customers, 'phone');
    await upsertMany(OrderModel, body.orders, 'orderNumber');
    await upsertMany(Payment, body.payments, 'receiptNumber');
    if (req.shop?.storeType === 'jewelry') await upsertMany(MetalRate, body.metalRates, undefined);
    res.json({ success: true, message: 'Restore processed', data: { inserted, updated, failed } });
  } catch (err) { next(err); }
};

module.exports = { backupShopData, restoreShopData };

