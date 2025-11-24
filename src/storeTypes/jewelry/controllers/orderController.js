const orderService = require('../services/orderService');
const Order = require('../models/JewelryOrder');
const { asyncHandler } = require('../../../utils/asyncHandler');
const { formatResponse, parsePagination, parseSort, getDateRange } = require('../../../utils/helpers');
const { AuditLogger, PerformanceLogger } = require('../../../utils/logger');
const { createError } = require('../../../utils/errors');

class JewelryOrderController {
  getOrders = asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const { status, customerId, period, priority, sortBy } = req.query;
    const sort = parseSort(sortBy, { createdAt: -1 });

    const query = { shopId: req.shopId };
    if (status) query.status = status;
    if (customerId) query.customerId = customerId;
    if (priority) query.priority = priority;
    if (period) {
      const { start, end } = getDateRange(period);
      query.createdAt = { $gte: start, $lte: end };
    }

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
      Order.countDocuments(query),
    ]);

    res.json(formatResponse(true, 'Orders fetched successfully', orders, { page, limit, total, pages: Math.ceil(total / limit) }));
  });

  getOrder = asyncHandler(async (req, res) => {
    const order = await PerformanceLogger.measureAsync('getOrder', async () => {
      return Order.findOne({ _id: req.params.id, shopId: req.shopId })
        .populate('customerId')
        .populate('assignedTo', 'name phone')
        .populate('createdBy', 'name')
        .populate('items.productId', 'name code')
        .lean()
        .exec();
    });
    if (!order) throw createError.notFound('Order');
    await AuditLogger.logAccess('Order', req.params.id, req);
    res.json(formatResponse(true, 'Order fetched successfully', order));
  });

  createOrder = asyncHandler(async (req, res) => {
    const order = await PerformanceLogger.measureAsync('createOrder', async () => {
      return orderService.createOrder(req.body, req.shopId, req.user._id);
    });
    await AuditLogger.logCreate('Order', order, req);
    res.status(201).json(formatResponse(true, 'Order created successfully', order));
  });

  updateOrder = asyncHandler(async (req, res) => {
    const { customerId, orderNumber, shopId, ...updateData } = req.body;
    const order = await Order.findOneAndUpdate({ _id: req.params.id, shopId: req.shopId }, updateData, { new: true, runValidators: true, context: 'query' })
      .populate('customerId', 'name phone')
      .lean();
    if (!order) throw createError.notFound('Order');
    await AuditLogger.logUpdate('Order', req.params.id, updateData, req);
    res.json(formatResponse(true, 'Order updated successfully', order));
  });

  updateOrderStatus = asyncHandler(async (req, res) => {
    const { status, notes } = req.body;
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, shopId: req.shopId },
      {
        $set: { status, ...(status === 'delivered' && { actualDeliveryDate: new Date() }) },
        $push: { statusHistory: { status, date: new Date(), updatedBy: req.user._id, notes } },
      },
      { new: true, runValidators: true }
    );
    if (!order) throw createError.notFound('Order');
    await AuditLogger.logUpdate('Order', req.params.id, { status, notes }, req);
    res.json(formatResponse(true, 'Order status updated successfully', order));
  });

  getTodaysOrders = asyncHandler(async (req, res) => {
    const { start, end } = getDateRange('today');
    const pipeline = [
      { $match: { shopId: req.shopId, $or: [ { deliveryDate: { $gte: start, $lte: end } }, { createdAt: { $gte: start, $lte: end } } ] } },
      { $facet: {
        deliveries: [
          { $match: { deliveryDate: { $gte: start, $lte: end }, status: { $ne: 'delivered' } } },
          { $sort: { priority: -1, deliveryDate: 1 } },
        ],
        newOrders: [ { $match: { createdAt: { $gte: start, $lte: end } } }, { $sort: { createdAt: -1 } }, { $limit: 10 } ],
        statistics: [ { $group: { _id: null, totalDeliveries: { $sum: { $cond: [ { $and: [ { $gte: ['$deliveryDate', start] }, { $lte: ['$deliveryDate', end] }, { $ne: ['$status', 'delivered'] } ] }, 1, 0 ] } }, newOrdersCount: { $sum: { $cond: [ { $gte: ['$createdAt', start] }, 1, 0 ] } }, totalRevenue: { $sum: { $cond: [ { $gte: ['$createdAt', start] }, '$totalAmount', 0 ] } } } } ] },
      },
    ];
    const [result] = await Order.aggregate(pipeline);
    res.json(formatResponse(true, "Today's orders fetched successfully", {
      deliveries: result.deliveries,
      newOrders: result.newOrders,
      summary: result.statistics[0] || { totalDeliveries: 0, newOrdersCount: 0, totalRevenue: 0 },
    }));
  });

  getPendingOrders = asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const sort = parseSort(req.query.sortBy, { createdAt: -1 });
    const query = { shopId: req.shopId, status: { $in: ['pending', 'confirmed', 'in_progress'] } };
    const [orders, total] = await Promise.all([
      Order.find(query).populate('customerId', 'name phone').populate('assignedTo', 'name').sort(sort).skip(skip).limit(limit).select('-__v -statusHistory').lean().exec(),
      Order.countDocuments(query),
    ]);
    res.json(formatResponse(true, 'Pending orders fetched successfully', orders, { page, limit, total, pages: Math.ceil(total / limit) }));
  });

  deleteOrder = asyncHandler(async (req, res) => {
    const order = await Order.findOneAndUpdate({ _id: req.params.id, shopId: req.shopId }, { status: 'cancelled' }, { new: true });
    await AuditLogger.logUpdate('Order', req.params.id, { status: 'cancelled' }, req);
    res.json(formatResponse(true, 'Order deleted successfully', order));
  });
}

module.exports = new JewelryOrderController();
