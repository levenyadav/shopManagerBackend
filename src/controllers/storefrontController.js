const { getStoreInfo, listProducts } = require('../services/storefrontService');
const Order = require('../models/Order');
const JewelryOrder = require('../storeTypes/jewelry/models/JewelryOrder');
const Product = require('../models/Product');
const User = require('../models/User');
const Customer = require('../models/Customer');
const { sendEmail, orderEmailHtml } = require('../services/notificationService');

class StorefrontController {
  async getStore(req, res, next) {
    try {
      if (!req.publicShop) return res.status(404).json({ success: false, message: 'Store not found' });
      const info = await getStoreInfo(req.publicShop);
      res.json({ success: true, message: 'Store info', data: info });
    } catch (err) { next(err); }
  }

  async getProducts(req, res, next) {
    try {
      if (!req.publicShop) return res.status(404).json({ success: false, message: 'Store not found' });
      const result = await listProducts(req.publicShop, req.query);
      res.json({ success: true, message: 'Products', data: result.items, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getProduct(req, res, next) {
    try {
      if (!req.publicShop) return res.status(404).json({ success: false, message: 'Store not found' });
      const products = await listProducts(req.publicShop);
      const p = products.find(x => String(x.id) === req.params.id);
      if (!p) return res.status(404).json({ success: false, message: 'Product not found' });
      res.json({ success: true, message: 'Product', data: p });
    } catch (err) { next(err); }
  }

  async createOrder(req, res, next) {
    try {
      if (!req.publicShop) return res.status(404).json({ success: false, message: 'Store not found' });
      const data = req.body || {};
      const owner = await User.findOne({ shopId: req.publicShop._id, role: 'owner' }).select('_id');
      if (!owner) return res.status(400).json({ success: false, message: 'Shop owner not found' });
      const itemsInput = Array.isArray(data.items) ? data.items : [];
      const items = [];
      for (const i of itemsInput) {
        const qty = i.quantity || 1;
        if (i.productId) {
          const p = await Product.findOne({ _id: i.productId, shopId: req.publicShop._id, isActive: true, onlineVisibility: true }).select('name onlinePrice onlineStock');
          if (!p) return res.status(400).json({ success: false, message: 'Invalid product in cart' });
          if (typeof p.onlineStock === 'number' && p.onlineStock < qty) {
            return res.status(400).json({ success: false, message: `Insufficient stock for ${p.name}` });
          }
          items.push({ productId: i.productId, type: 'readymade', name: p.name, quantity: qty, price: i.price ?? p.onlinePrice ?? 0 });
        } else {
          items.push({ type: 'custom', name: i.name, quantity: qty, price: i.price ?? 0 });
        }
      }
      const total = items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);
      const OrderModel = req.publicShop.storeType === 'jewelry' ? JewelryOrder : Order;
      const orderNumber = `ON-${Date.now()}`;
      const orderDoc = await OrderModel.create({
        shopId: req.publicShop._id,
        orderNumber,
        customerId: data.customerId,
        items,
        totalAmount: total,
        paidAmount: 0,
        balanceAmount: total,
        status: 'pending',
        priority: 'normal',
        deliveryDate: data.deliveryDate || new Date(Date.now() + 7*24*3600*1000),
        notes: data.notes || 'Online order',
        createdBy: owner._id
      });
      try {
        const notificationsEnabled = !!(req.publicShop.storeConfig?.storeSettings?.notifications?.emailEnabled);
        if (notificationsEnabled && data.customerId) {
          const customer = await Customer.findById(data.customerId).select('name email');
          if (customer?.email) {
            const html = orderEmailHtml(req.publicShop, orderDoc, customer, 'pending');
            await sendEmail(customer.email, `Order ${orderNumber} created`, html);
          }
        }
      } catch (err) {
        const { logger } = require('../utils/logger');
        logger.warn(`Email notification failed: ${err.message}`);
      }
      res.status(201).json({ success: true, message: 'Order created', data: orderDoc });
    } catch (err) { next(err); }
  }
}

module.exports = new StorefrontController();
