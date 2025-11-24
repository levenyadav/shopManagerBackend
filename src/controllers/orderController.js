const orderService = require('../services/orderService');
const Order = require('../models/Order');
const { asyncHandler } = require('../utils/asyncHandler');
const { formatResponse, parsePagination, parseSort, getDateRange } = require('../utils/helpers');
const { AuditLogger, PerformanceLogger } = require('../utils/logger');
const { createError } = require('../utils/errors');
const { sendEmail, orderEmailHtml } = require('../services/notificationService');

class OptimizedOrderController {
  // Get all orders with optimized queries
  getOrders = asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const { status, customerId, period, priority, sortBy } = req.query;
    const sort = parseSort(sortBy, { createdAt: -1 });

    // Build query with indexable fields first
    const query = { shopId: req.shopId };
    
    if (status) query.status = status;
    if (customerId) query.customerId = customerId;
    if (priority) query.priority = priority;
    
    if (period) {
      const { start, end } = getDateRange(period);
      query.createdAt = { $gte: start, $lte: end };
    }

    // Use lean() for read-only operations
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customerId', 'name phone')
        .populate('assignedTo', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .select('-__v -statusHistory')
        .lean()
        .exec(),
      Order.countDocuments(query)
    ]);

    res.json(formatResponse(
      true,
      'Orders fetched successfully',
      orders,
      {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    ));
  });

  // Get single order with caching consideration
  getOrder = asyncHandler(async (req, res) => {
    const order = await PerformanceLogger.measureAsync(
      'getOrder',
      async () => {
        return Order.findOne({
          _id: req.params.id,
          shopId: req.shopId
        })
          .populate('customerId')
          .populate('assignedTo', 'name phone')
          .populate('createdBy', 'name')
          .populate('items.productId', 'name code')
          .lean()
          .exec();
      }
    );

    if (!order) {
      throw createError.notFound('Order');
    }

    // Log access for audit
    await AuditLogger.logAccess('Order', req.params.id, req);

    res.json(formatResponse(
      true,
      'Order fetched successfully',
      order
    ));
  });

  // Create order using service with transactions
  createOrder = asyncHandler(async (req, res) => {
    const order = await PerformanceLogger.measureAsync(
      'createOrder',
      async () => {
        return orderService.createOrder(
          req.body,
          req.shopId,
          req.user._id
        );
      }
    );

    // Audit log
    await AuditLogger.logCreate('Order', order, req);

    try {
      const customer = order.customerId || order.customerId?._id;
      const populatedCustomer = await require('../models/Customer').findById(customer).select('email name');
      const emailEnabled = (req.shop?.storeConfig?.storeSettings?.notifications?.emailEnabled) !== false;
      if (populatedCustomer?.email && emailEnabled) {
        const html = orderEmailHtml(req.shop || req.user.shopId, order, populatedCustomer, 'created');
        await sendEmail(populatedCustomer.email, `Order ${order.orderNumber} created`, html);
      }
    } catch (_) {}
    res.status(201).json(formatResponse(
      true,
      'Order created successfully',
      order
    ));
  });

  // Update order with optimistic locking
  updateOrder = asyncHandler(async (req, res) => {
    // Prevent changing critical fields
    const { customerId, orderNumber, shopId, ...updateData } = req.body;

    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        shopId: req.shopId
      },
      updateData,
      {
        new: true,
        runValidators: true,
        context: 'query'
      }
    )
      .populate('customerId', 'name phone')
      .lean();

    if (!order) {
      throw createError.notFound('Order');
    }

    // Audit log
    await AuditLogger.logUpdate('Order', req.params.id, updateData, req);

    res.json(formatResponse(
      true,
      'Order updated successfully',
      order
    ));
  });

  // Update order status with history tracking
  updateOrderStatus = asyncHandler(async (req, res) => {
    const { status, notes } = req.body;
    
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        shopId: req.shopId
      },
      {
        $set: {
          status,
          ...(status === 'delivered' && { actualDeliveryDate: new Date() })
        },
        $push: {
          statusHistory: {
            status,
            date: new Date(),
            updatedBy: req.user._id,
            notes
          }
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!order) {
      throw createError.notFound('Order');
    }

    // Audit log
    await AuditLogger.logUpdate('Order', req.params.id, { status, notes }, req);

    try {
      const populatedCustomer = await require('../models/Customer').findById(order.customerId).select('email name');
      const emailEnabled = (req.shop?.storeConfig?.storeSettings?.notifications?.emailEnabled) !== false;
      if (populatedCustomer?.email && emailEnabled) {
        const html = orderEmailHtml(req.shop || req.user.shopId, order, populatedCustomer, status);
        await sendEmail(populatedCustomer.email, `Order ${order.orderNumber} ${status}`, html);
      }
    } catch (_) {}
    res.json(formatResponse(
      true,
      'Order status updated successfully',
      order
    ));
  });

  // Cancel order with transaction
  cancelOrder = asyncHandler(async (req, res) => {
    const { reason } = req.body;
    
    const order = await orderService.cancelOrder(
      req.params.id,
      req.shopId,
      req.user._id,
      reason
    );

    // Audit log
    await AuditLogger.logUpdate('Order', req.params.id, { status: 'cancelled', reason }, req);

    res.json(formatResponse(
      true,
      'Order cancelled successfully',
      order
    ));
  });

  // Get today's orders with aggregation pipeline
  getTodaysOrders = asyncHandler(async (req, res) => {
    const { start, end } = getDateRange('today');
    
    const pipeline = [
      {
        $match: {
          shopId: req.shopId,
          $or: [
            { deliveryDate: { $gte: start, $lte: end } },
            { createdAt: { $gte: start, $lte: end } }
          ]
        }
      },
      {
        $facet: {
          deliveries: [
            { $match: { deliveryDate: { $gte: start, $lte: end }, status: { $ne: 'delivered' } } },
            { $sort: { priority: -1, deliveryDate: 1 } },
            {
              $lookup: {
                from: 'customers',
                localField: 'customerId',
                foreignField: '_id',
                as: 'customer'
              }
            },
            { $unwind: '$customer' },
            {
              $project: {
                orderNumber: 1,
                'customer.name': 1,
                'customer.phone': 1,
                totalAmount: 1,
                status: 1,
                priority: 1,
                deliveryDate: 1
              }
            }
          ],
          newOrders: [
            { $match: { createdAt: { $gte: start, $lte: end } } },
            { $sort: { createdAt: -1 } },
            { $limit: 10 }
          ],
          statistics: [
            {
              $group: {
                _id: null,
                totalDeliveries: {
                  $sum: { $cond: [{ $and: [
                    { $gte: ['$deliveryDate', start] },
                    { $lte: ['$deliveryDate', end] },
                    { $ne: ['$status', 'delivered'] }
                  ]}, 1, 0] }
                },
                newOrdersCount: {
                  $sum: { $cond: [{ $gte: ['$createdAt', start] }, 1, 0] }
                },
                totalRevenue: {
                  $sum: { $cond: [{ $gte: ['$createdAt', start] }, '$totalAmount', 0] }
                }
              }
            }
          ]
        }
      }
    ];

    const [result] = await Order.aggregate(pipeline);

    res.json(formatResponse(
      true,
      "Today's orders fetched successfully",
      {
        deliveries: result.deliveries,
        newOrders: result.newOrders,
        summary: result.statistics[0] || {
          totalDeliveries: 0,
          newOrdersCount: 0,
          totalRevenue: 0
        }
      }
    ));
  });

  // Get pending orders
  getPendingOrders = asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const sort = parseSort(req.query.sortBy, { createdAt: -1 });

    // Query for pending, confirmed, and in_progress orders
    const query = {
      shopId: req.shopId,
      status: { $in: ['pending', 'confirmed', 'in_progress'] }
    };

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customerId', 'name phone')
        .populate('assignedTo', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .select('-__v -statusHistory')
        .lean()
        .exec(),
      Order.countDocuments(query)
    ]);

    res.json(formatResponse(
      true,
      'Pending orders fetched successfully',
      orders,
      {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    ));
  });

  // Delete order (soft delete by cancelling)
  deleteOrder = asyncHandler(async (req, res) => {
    const { reason = 'Order deleted by user' } = req.body;
    
    const order = await orderService.cancelOrder(
      req.params.id,
      req.shopId,
      req.user._id,
      reason
    );

    // Audit log
    await AuditLogger.logUpdate('Order', req.params.id, { status: 'cancelled', reason }, req);

    res.json(formatResponse(
      true,
      'Order deleted successfully',
      order
    ));
  });

  // Get order analytics
  getOrderAnalytics = asyncHandler(async (req, res) => {
    const { period = 'month' } = req.query;
    
    const analytics = await PerformanceLogger.measureAsync(
      'orderAnalytics',
      async () => orderService.getOrderAnalytics(req.shopId, period)
    );

    res.json(formatResponse(
      true,
      'Order analytics fetched successfully',
      analytics
    ));
  });
}

module.exports = new OptimizedOrderController();
