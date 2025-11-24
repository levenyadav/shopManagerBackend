const JewelryOrder = require('../models/JewelryOrder');
const JewelryProduct = require('../models/JewelryProduct');
const Customer = require('../../../models/Customer');
const Payment = require('../../../models/Payment');
const { TransactionManager } = require('../../../utils/database');
const { createError } = require('../../../utils/errors');
const { generateOrderNumber, generateReceiptNumber } = require('../../../utils/helpers');
const pricing = require('./pricingService');
const { computePackaging } = require('../../../services/packagingService');

class JewelryOrderService {
  async createOrder(orderData, shopId, userId) {
    return TransactionManager.runTransactionWithRetry(async (session) => {
      const customer = await this.validateCustomer(orderData.customerId, shopId, session);
      const orderNumber = generateOrderNumber(shopId);

      const processedItems = [];
      const inventoryUpdates = [];

      for (const item of orderData.items) {
        let product;
        if (item.productId) {
          const query = JewelryProduct.findOne({ _id: item.productId, shopId, isActive: true });
          product = await (session ? query.session(session) : query);
          if (!product) throw createError.notFound(`Product ${item.productId}`);
        } else if (item.code || item.name) {
          const lookup = JewelryProduct.findOne({
            shopId,
            isActive: true,
            ...(item.code ? { code: item.code } : { name: item.name })
          });
          product = await (session ? lookup.session(session) : lookup);
        }

        let price = item.price;
        if (price == null) {
          const latestRate = await pricing.getLatestRate(shopId, item.jewelry?.metalType, item.jewelry?.purity);
          price = pricing.computeItemPrice(item, latestRate);
        }

        processedItems.push({ ...item, name: item.name || product?.name, price });

        if (product) {
          inventoryUpdates.push({ product, item });
        }
      }

      const shop = await require('../../../models/Shop').findById(shopId).select('storeConfig storeType');
      const packaging = computePackaging({ items: processedItems, packaging: orderData.packaging }, shop.storeConfig?.storeSettings, shop.storeType);
      if (packaging.mode === 'per_item') {
        processedItems.forEach((it, idx) => { it.packaging = { rate: packaging.perItem[idx]?.rate || 0, amount: packaging.perItem[idx]?.amount || 0, custom: !!it.packaging?.rate }; });
      }

      const [order] = await JewelryOrder.create([{
        ...orderData,
        shopId,
        orderNumber,
        items: processedItems,
        packaging: { mode: packaging.mode, rate: packaging.rate, amount: packaging.amount, notes: orderData.packaging?.notes, custom: !!orderData.packaging?.rate },
        createdBy: userId,
        statusHistory: [{ status: 'pending', date: new Date(), updatedBy: userId, notes: 'Order created' }],
      }], { session });

      await this.updateInventory(inventoryUpdates, session);
      await this.updateCustomerStats(customer, order, session);

      if (orderData.paidAmount && orderData.paidAmount > 0) {
        await this.createPaymentRecord(order, orderData.paidAmount, userId, session);
      }

      await order.populate([
        { path: 'customerId', select: 'name phone' },
        { path: 'createdBy', select: 'name' },
      ]);

      return order;
    });
  }

  async validateCustomer(customerId, shopId, session) {
    const query = Customer.findOne({ _id: customerId, shopId, isActive: true });
    const customer = await (session ? query.session(session) : query);
    if (!customer) throw createError.notFound('Customer');
    return customer;
  }

  async updateInventory(updates, session) {
    for (const { product, item } of updates) {
      if (product.stock.unit === 'pieces') {
        const deductQty = Math.max(0, item.quantity || 0);
        if (product.stock.quantity < deductQty) {
          throw createError.business('Insufficient stock');
        }
        product.stock.quantity = product.stock.quantity - deductQty;
      } else if (product.stock.unit === 'grams') {
        const perUnitWeight = item.jewelry?.netWeight || 0;
        const totalWeight = perUnitWeight * (item.quantity || 1);
        if (product.stock.quantity < totalWeight) {
          throw createError.business('Insufficient stock');
        }
        product.stock.quantity = product.stock.quantity - totalWeight;
      }
      product.statistics.totalSold += item.quantity;
      product.statistics.totalRevenue += item.price * item.quantity;
      product.statistics.lastSoldDate = new Date();
      await product.save({ session });
    }
  }

  async updateCustomerStats(customer, order, session) {
    customer.statistics.totalOrders += 1;
    customer.statistics.totalSpent += order.totalAmount;
    customer.statistics.lastOrderDate = new Date();
    await customer.save({ session });
  }

  async createPaymentRecord(order, amount, userId, session) {
    const receiptNumber = generateReceiptNumber();
    const paymentType = amount >= order.totalAmount ? 'final' : 'advance';
    const paymentData = {
      shopId: order.shopId,
      orderId: order._id,
      customerId: order.customerId,
      amount,
      type: paymentType,
      method: 'cash',
      receiptNumber,
      notes: `Payment for order ${order.orderNumber}`,
      createdBy: userId,
    };
    if (session) {
      const [payment] = await Payment.create([paymentData], { session });
      return payment;
    }
    return Payment.create(paymentData);
  }
}

module.exports = new JewelryOrderService();
