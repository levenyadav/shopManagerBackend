const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const { TransactionManager } = require('../utils/database');
const { createError, InsufficientStockError } = require('../utils/errors');
const { generateOrderNumber, generateReceiptNumber } = require('../utils/helpers');
const { computePackaging } = require('./packagingService');

class OrderService {
  /**
   * Create order with transaction support
   */
  async createOrder(orderData, shopId, userId) {
    return TransactionManager.runTransactionWithRetry(async (session) => {
      // 1. Validate customer
      const customer = await this.validateCustomer(orderData.customerId, shopId, session);
      
      // 2. Generate order number
      const orderNumber = generateOrderNumber(shopId);
      
      // 3. Process items and update inventory
      const { processedItems, inventoryUpdates } = await this.processOrderItems(
        orderData.items,
        shopId,
        session
      );

      const shop = await require('../models/Shop').findById(shopId).select('storeConfig storeType');
      const packaging = computePackaging({ items: processedItems, packaging: orderData.packaging }, shop.storeConfig?.storeSettings, shop.storeType);
      if (packaging.mode === 'per_item') {
        processedItems.forEach((it, idx) => { it.packaging = { rate: packaging.perItem[idx]?.rate || 0, amount: packaging.perItem[idx]?.amount || 0, custom: !!it.packaging?.rate }; });
      }
      
      // 4. Create order
      const order = await this.createOrderDocument({
        ...orderData,
        shopId,
        orderNumber,
        items: processedItems,
        packaging: { mode: packaging.mode, rate: packaging.rate, amount: packaging.amount, notes: orderData.packaging?.notes, custom: !!orderData.packaging?.rate },
        createdBy: userId,
        statusHistory: [{
          status: 'pending',
          date: new Date(),
          updatedBy: userId,
          notes: 'Order created'
        }]
      }, session);
      
      // 5. Update inventory
      await this.updateInventory(inventoryUpdates, session);
      
      // 6. Update customer statistics
      await this.updateCustomerStats(customer, order, session);
      
      // 7. Create payment record if paidAmount > 0
      if (orderData.paidAmount && orderData.paidAmount > 0) {
        await this.createPaymentRecord(order, orderData.paidAmount, userId, session);
      }
      
      // 8. Populate and return
      await order.populate([
        { path: 'customerId', select: 'name phone' },
        { path: 'createdBy', select: 'name' }
      ]);
      
      return order;
    });
  }

  /**
   * Validate customer exists and is active
   */
  async validateCustomer(customerId, shopId, session) {
    const query = Customer.findOne({
      _id: customerId,
      shopId,
      isActive: true
    });
    
    const customer = await (session ? query.session(session) : query);

    if (!customer) {
      throw createError.notFound('Customer');
    }

    return customer;
  }

  /**
   * Process order items and prepare inventory updates
   */
  async processOrderItems(items, shopId, session) {
    const processedItems = [];
    const inventoryUpdates = [];

    for (const item of items) {
      if (item.productId) {
        const query = Product.findOne({
          _id: item.productId,
          shopId,
          isActive: true
        });
        
        const product = await (session ? query.session(session) : query);

        if (!product) {
          throw createError.notFound(`Product ${item.productId}`);
        }

        // Check and prepare inventory update for readymade items
        if (item.type === 'readymade') {
          const stockUpdate = this.prepareStockUpdate(product, item);
          inventoryUpdates.push({
            product,
            update: stockUpdate
          });
        }

        processedItems.push({
          ...item,
          name: item.name || product.name,
          costPrice: product.costPrice // Track profit margin
        });
      } else {
        processedItems.push(item);
      }
    }

    return { processedItems, inventoryUpdates };
  }

  /**
   * Prepare stock update for a product
   */
  prepareStockUpdate(product, item) {
    const availableStock = item.size 
      ? product.stock.sizeWiseStock?.get(item.size) || 0
      : product.stock.quantity;

    if (availableStock < item.quantity) {
      throw new InsufficientStockError(
        product.name,
        availableStock,
        item.quantity
      );
    }

    return {
      productId: product._id,
      size: item.size,
      quantity: item.quantity,
      type: 'deduct'
    };
  }

  /**
   * Update inventory for all items
   */
  async updateInventory(updates, session) {
    for (const { product, update } of updates) {
      if (update.size) {
        const currentStock = product.stock.sizeWiseStock.get(update.size) || 0;
        product.stock.sizeWiseStock.set(update.size, currentStock - update.quantity);
        
        // Recalculate total
        product.stock.quantity = Array.from(product.stock.sizeWiseStock.values())
          .reduce((total, qty) => total + qty, 0);
      } else {
        product.stock.quantity -= update.quantity;
      }

      // Update statistics
      product.statistics.totalSold += update.quantity;
      product.statistics.totalRevenue += product.sellingPrice * update.quantity;
      product.statistics.lastSoldDate = new Date();

      await product.save({ session });

      // Create inventory transaction record
      // TODO: Add InventoryTransaction model and record
    }
  }

  /**
   * Create order document
   */
  async createOrderDocument(orderData, session) {
    const [order] = await Order.create([orderData], { session });
    return order;
  }

  /**
   * Update customer statistics
   */
  async updateCustomerStats(customer, order, session) {
    customer.statistics.totalOrders += 1;
    customer.statistics.totalSpent += order.totalAmount;
    customer.statistics.lastOrderDate = new Date();
    await customer.save({ session });
  }

  /**
   * Create payment record for order
   */
  async createPaymentRecord(order, amount, userId, session) {
    const receiptNumber = generateReceiptNumber();
    
    // Determine payment type based on amount vs total
    const paymentType = amount >= order.totalAmount ? 'final' : 'advance';
    
    const paymentData = {
      shopId: order.shopId,
      orderId: order._id,
      customerId: order.customerId,
      amount,
      type: paymentType,
      method: 'cash', // Default method, can be changed later
      receiptNumber,
      notes: `Payment for order ${order.orderNumber}`,
      createdBy: userId
    };
    
    if (session) {
      const [payment] = await Payment.create([paymentData], { session });
      return payment;
    } else {
      return await Payment.create(paymentData);
    }
  }

  /**
   * Cancel order and restore inventory
   */
  async cancelOrder(orderId, shopId, userId, reason) {
    return TransactionManager.runTransactionWithRetry(async (session) => {
      const query = Order.findOne({
        _id: orderId,
        shopId
      });
      
      const order = await (session ? query.session(session) : query);

      if (!order) {
        throw createError.notFound('Order');
      }

      if (order.status === 'delivered') {
        throw createError.business('Cannot cancel delivered order');
      }

      if (order.status === 'cancelled') {
        throw createError.business('Order already cancelled');
      }

      // Restore inventory for readymade items
      await this.restoreInventory(order.items, shopId, session);

      // Update order status
      order.status = 'cancelled';
      order.statusHistory.push({
        status: 'cancelled',
        date: new Date(),
        updatedBy: userId,
        notes: reason || 'Order cancelled'
      });

      await order.save({ session });

      return order;
    });
  }

  /**
   * Restore inventory for cancelled order
   */
  async restoreInventory(items, shopId, session) {
    for (const item of items) {
      if (item.productId && item.type === 'readymade') {
        const query = Product.findOne({
          _id: item.productId,
          shopId
        });
        
        const product = await (session ? query.session(session) : query);

        if (product) {
          if (item.size) {
            const currentStock = product.stock.sizeWiseStock.get(item.size) || 0;
            product.stock.sizeWiseStock.set(item.size, currentStock + item.quantity);
            
            // Recalculate total
            product.stock.quantity = Array.from(product.stock.sizeWiseStock.values())
              .reduce((total, qty) => total + qty, 0);
          } else {
            product.stock.quantity += item.quantity;
          }

          // Adjust statistics
          product.statistics.totalSold = Math.max(0, product.statistics.totalSold - item.quantity);
          
          await product.save({ session });
        }
      }
    }
  }

  /**
   * Get order analytics
   */
  async getOrderAnalytics(shopId, period) {
    const pipeline = [
      { $match: { shopId: mongoose.Types.ObjectId(shopId) } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          avgOrderValue: { $avg: '$totalAmount' },
          totalPending: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          totalCompleted: {
            $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] }
          }
        }
      }
    ];

    const [analytics] = await Order.aggregate(pipeline);
    return analytics || {
      totalOrders: 0,
      totalRevenue: 0,
      avgOrderValue: 0,
      totalPending: 0,
      totalCompleted: 0
    };
  }
}

module.exports = new OrderService();
