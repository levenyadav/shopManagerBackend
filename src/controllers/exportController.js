const Customer = require('../models/Customer');
const Payment = require('../models/Payment');
const BoutiqueOrder = require('../models/Order');
const JewelryOrder = require('../storeTypes/jewelry/models/JewelryOrder');

const toCSVValue = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v).replace(/"/g, '""');
  return `"${s}"`;
};

const exportCustomersCSV = async (req, res, next) => {
  try {
    const { search, tags, from, to } = req.query;
    const query = { shopId: req.shopId, isActive: true };
    if (search) query.$or = [{ name: { $regex: search, $options: 'i' } }, { phone: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    if (tags) query.tags = { $in: tags.split(',').map(x => x.trim()) };
    if (from || to) query.createdAt = { ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(to) } : {}) };
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="customers.csv"');
    res.write('name,phone,email,address,tags,totalOrders,totalSpent,lastOrderDate\n');
    const cursor = Customer.find(query).cursor();
    for await (const c of cursor) {
      const address = [c.address?.street, c.address?.city, c.address?.state, c.address?.pincode].filter(Boolean).join(' ');
      const line = [toCSVValue(c.name), toCSVValue(c.phone), toCSVValue(c.email || ''), toCSVValue(address), toCSVValue((c.tags || []).join('|')), toCSVValue(c.statistics?.totalOrders || 0), toCSVValue(c.statistics?.totalSpent || 0), toCSVValue(c.statistics?.lastOrderDate || '')].join(',');
      res.write(line + '\n');
    }
    res.end();
  } catch (err) { next(err); }
};

const exportOrdersCSV = async (req, res, next) => {
  try {
    const { status, from, to } = req.query;
    const OrderModel = req.shop?.storeType === 'jewelry' ? JewelryOrder : BoutiqueOrder;
    const query = { shopId: req.shopId };
    if (status) query.status = status;
    if (from || to) query.createdAt = { ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(to) } : {}) };
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
    res.write('orderNumber,customerName,customerPhone,status,totalAmount,paidAmount,balanceAmount,deliveryDate,createdAt\n');
    const cursor = OrderModel.find(query).populate('customerId', 'name phone').cursor();
    for await (const o of cursor) {
      const line = [toCSVValue(o.orderNumber), toCSVValue(o.customerId?.name || ''), toCSVValue(o.customerId?.phone || ''), toCSVValue(o.status), toCSVValue(o.totalAmount), toCSVValue(o.paidAmount), toCSVValue(o.balanceAmount), toCSVValue(o.deliveryDate || ''), toCSVValue(o.createdAt)].join(',');
      res.write(line + '\n');
    }
    res.end();
  } catch (err) { next(err); }
};

const exportPaymentsCSV = async (req, res, next) => {
  try {
    const { method, from, to } = req.query;
    const query = { shopId: req.shopId };
    if (method) query.method = method;
    if (from || to) query.createdAt = { ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(to) } : {}) };
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="payments.csv"');
    res.write('receiptNumber,orderNumber,customerName,amount,method,type,transactionId,date\n');
    const cursor = Payment.find(query).populate('orderId', 'orderNumber customerId').populate('customerId', 'name').cursor();
    for await (const p of cursor) {
      const line = [toCSVValue(p.receiptNumber || ''), toCSVValue(p.orderId?.orderNumber || ''), toCSVValue(p.customerId?.name || ''), toCSVValue(p.amount), toCSVValue(p.method), toCSVValue(p.type), toCSVValue(p.transactionId || ''), toCSVValue(p.createdAt)].join(',');
      res.write(line + '\n');
    }
    res.end();
  } catch (err) { next(err); }
};

module.exports = { exportCustomersCSV, exportOrdersCSV, exportPaymentsCSV };

