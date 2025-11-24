const Payment = require('../models/Payment');
const Customer = require('../models/Customer');
const JewelryOrder = require('../storeTypes/jewelry/models/JewelryOrder');
const BoutiqueOrder = require('../models/Order');
const { 
  formatResponse, 
  parsePagination, 
  parseSort,
  generateReceiptNumber,
  getDateRange,
  formatCurrency
} = require('../utils/helpers');
const { buildHtml, renderPdf } = require('../services/invoiceService');
const { sendEmail, paymentReceiptHtml } = require('../services/notificationService');

const resolveOrderModel = (req) => {
  const storeType = req.shop?.storeType || 'boutique';
  return storeType === 'jewelry' ? JewelryOrder : BoutiqueOrder;
};

class PaymentController {
  // Get all payments
  async getPayments(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { orderId, customerId, method, period, sortBy } = req.query;
      const sort = parseSort(sortBy, { createdAt: -1 });

      // Build query
      const query = { shopId: req.shopId };
      
      if (orderId) {
        query.orderId = orderId;
      }
      
      if (customerId) {
        query.customerId = customerId;
      }
      
      if (method) {
        query.method = method;
      }
      
      if (period) {
        const { start, end } = getDateRange(period);
        query.createdAt = { $gte: start, $lte: end };
      }

      // Execute query
      const [payments, total] = await Promise.all([
        Payment.find(query)
          .populate('orderId', 'orderNumber')
          .populate('customerId', 'name phone')
          .populate('createdBy', 'name')
          .sort(sort)
          .skip(skip)
          .limit(limit),
        Payment.countDocuments(query)
      ]);

      res.json(formatResponse(
        true,
        'Payments fetched successfully',
        payments,
        {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      ));
    } catch (error) {
      next(error);
    }
  }

  // Create payment for order
  async createPayment(req, res, next) {
    try {
      const { orderId, amount, type, method, transactionId, notes } = req.body;

      // Find order
      const OrderModel = resolveOrderModel(req);
      const order = await OrderModel.findOne({
        _id: orderId,
        shopId: req.shopId
      });

      if (!order) {
        return res.status(404).json(formatResponse(
          false,
          'Order not found'
        ));
      }

      // Validate payment amount
      const remainingAmount = order.balanceAmount;
      if (type !== 'refund' && amount > remainingAmount) {
        return res.status(400).json(formatResponse(
          false,
          `Payment amount exceeds balance. Balance: ${formatCurrency(remainingAmount)}`
        ));
      }

      // Generate receipt number
      const receiptNumber = generateReceiptNumber();

      // Create payment
      const payment = await Payment.create({
        shopId: req.shopId,
        orderId: order._id,
        customerId: order.customerId,
        amount,
        type,
        method,
        transactionId,
        receiptNumber,
        notes,
        createdBy: req.user._id
      });

      // Update order payment status
      if (type !== 'refund') {
        order.paidAmount += amount;
      } else {
        order.paidAmount -= amount;
      }
      
      await order.save();

      // Build response with minimal order info
      const orderForResp = await OrderModel.findById(order._id).select('orderNumber balanceAmount');

      try {
        const link = `${req.protocol}://${req.get('host')}${require('../config/environment').API_VERSION}/payments/${payment._id}/invoice.pdf`;
        const customer = await require('../models/Customer').findById(order.customerId).select('email name');
        const emailEnabled = (req.shop?.storeConfig?.storeSettings?.notifications?.emailEnabled) !== false;
        if (customer?.email && emailEnabled) {
          const html = paymentReceiptHtml(req.shop || req.user.shopId, order, payment, link);
          await sendEmail(customer.email, `Receipt ${order.orderNumber}`, html);
        }
      } catch (_) {}
      res.status(201).json(formatResponse(
        true,
        'Payment recorded successfully',
        {
          payment,
          order: orderForResp
        }
      ));
    } catch (error) {
      next(error);
    }
  }

  // Get payment details
  async getPayment(req, res, next) {
    try {
      const payment = await Payment.findOne({
        _id: req.params.id,
        shopId: req.shopId
      })
        .populate('orderId')
        .populate('customerId')
        .populate('createdBy', 'name');

      if (!payment) {
        return res.status(404).json(formatResponse(
          false,
          'Payment not found'
        ));
      }

      res.json(formatResponse(
        true,
        'Payment fetched successfully',
        payment
      ));
    } catch (error) {
      next(error);
    }
  }

  // Get pending payments (customers with balance)
  async getPendingPayments(req, res, next) {
    try {
      const OrderModel = resolveOrderModel(req);
      const pendingOrders = await OrderModel.find({
        shopId: req.shopId,
        balanceAmount: { $gt: 0 },
        status: { $ne: 'cancelled' }
      })
        .populate('customerId', 'name phone email')
        .sort({ balanceAmount: -1 });

      const summary = {
        totalPending: pendingOrders.reduce((sum, order) => sum + order.balanceAmount, 0),
        totalOrders: pendingOrders.length,
        orders: pendingOrders
      };

      res.json(formatResponse(
        true,
        'Pending payments fetched successfully',
        summary
      ));
    } catch (error) {
      next(error);
    }
  }

  // Get payment summary for a period
  async getPaymentSummary(req, res, next) {
    try {
      const { period = 'month' } = req.query;
      const { start, end } = getDateRange(period);

      const [payments, orders] = await Promise.all([
        Payment.aggregate([
          {
            $match: {
              shopId: req.shopId,
              createdAt: { $gte: start, $lte: end },
              type: { $ne: 'refund' }
            }
          },
          {
            $group: {
              _id: '$method',
              count: { $sum: 1 },
              total: { $sum: '$amount' }
            }
          }
        ]),
        (resolveOrderModel(req)).aggregate([
          {
            $match: {
              shopId: req.shopId,
              createdAt: { $gte: start, $lte: end }
            }
          },
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              totalAmount: { $sum: '$totalAmount' },
              totalPaid: { $sum: '$paidAmount' },
              totalPending: { $sum: '$balanceAmount' }
            }
          }
        ])
      ]);

      const summary = {
        period: { start, end },
        payments: {
          byMethod: payments,
          total: payments.reduce((sum, p) => sum + p.total, 0)
        },
        orders: orders[0] || {
          totalOrders: 0,
          totalAmount: 0,
          totalPaid: 0,
          totalPending: 0
        }
      };

      res.json(formatResponse(
        true,
        'Payment summary fetched successfully',
        summary
      ));
    } catch (error) {
      next(error);
    }
  }

  // Generate invoice (basic implementation)
  async generateInvoice(req, res, next) {
    try {
      const payment = await Payment.findOne({
        _id: req.params.id,
        shopId: req.shopId
      }).populate('shopId');

      if (!payment) {
        return res.status(404).json(formatResponse(
          false,
          'Payment not found'
        ));
      }

      const OrderModel = resolveOrderModel(req);
      const order = await OrderModel.findById(payment.orderId).populate('customerId');

      const paymentsHistory = await Payment.find({ shopId: req.shopId, orderId: order._id })
        .sort({ createdAt: 1 })
        .select('amount method type transactionId receiptNumber createdAt');
      const totalPaidSoFar = paymentsHistory
        .filter(p => p.type !== 'refund')
        .reduce((sum, p) => sum + p.amount, 0);

      // In production, generate PDF invoice
      const branding = (req.shop?.storeConfig?.storeSettings?.branding) || {};
      const invoices = (req.shop?.storeConfig?.storeSettings?.invoices) || {};
      const contact = (req.shop?.storeConfig?.storeSettings?.contact) || {};
      const invoice = {
        invoiceNumber: `INV-${payment.receiptNumber}`,
        date: payment.createdAt,
        shop: {
          name: payment.shopId.name,
          phone: payment.shopId.phone,
          address: payment.shopId.address
        },
        customer: {
          name: order.customerId.name,
          phone: order.customerId.phone,
          address: order.customerId.address
        },
        order: {
          orderNumber: order.orderNumber,
          items: order.items,
          totalAmount: order.totalAmount,
          paidAmount: order.paidAmount,
          balanceAmount: order.balanceAmount
        },
        payment: {
          amount: payment.amount,
          method: payment.method,
          type: payment.type,
          transactionId: payment.transactionId
        },
        paymentsHistory: paymentsHistory,
        totalPaidSoFar,
        brandColor: branding.brandColor,
        invoiceFooter: branding.invoiceFooter,
        logoUrl: branding.logoUrl,
        contact,
        currencyCode: invoices.defaultCurrency || 'INR',
        showCertification: !!invoices.showCertification,
        theme: req.query?.theme === 'dark' ? 'dark' : 'light'
      };

      res.json(formatResponse(
        true,
        'Invoice generated successfully',
        invoice
      ));
    } catch (error) {
      next(error);
    }
  }

  async generateInvoicePdf(req, res, next) {
    try {
      const payment = await Payment.findOne({ _id: req.params.id, shopId: req.shopId }).populate('shopId');
      if (!payment) {
        return res.status(404).json(formatResponse(false, 'Payment not found'));
      }
      const OrderModel = resolveOrderModel(req);
      const order = await OrderModel.findById(payment.orderId).populate('customerId');
      const paymentsHistory = await Payment.find({ shopId: req.shopId, orderId: order._id })
        .sort({ createdAt: 1 })
        .select('amount method type transactionId receiptNumber createdAt');
      const totalPaidSoFar = paymentsHistory
        .filter(p => p.type !== 'refund')
        .reduce((sum, p) => sum + p.amount, 0);
      const branding = (req.shop?.storeConfig?.storeSettings?.branding) || {};
      const invoices = (req.shop?.storeConfig?.storeSettings?.invoices) || {};
      const contact = (req.shop?.storeConfig?.storeSettings?.contact) || {};
      const notify = (req.shop?.storeConfig?.storeSettings?.notifications) || {};
      const vm = {
        shop: payment.shopId,
        customer: order.customerId,
        order: {
          orderNumber: order.orderNumber,
          items: order.items,
          totalAmount: order.totalAmount,
          paidAmount: order.paidAmount,
          balanceAmount: order.balanceAmount
        },
        payment: {
          amount: payment.amount,
          method: payment.method,
          type: payment.type,
          transactionId: payment.transactionId,
          date: payment.createdAt,
          receiptNumber: payment.receiptNumber
        },
        paymentsHistory,
        totalPaidSoFar,
        invoiceNumber: `INV-${payment.receiptNumber}`,
        storeType: req.shop?.storeType,
        brandColor: branding.brandColor || '#111827',
        invoiceFooter: branding.invoiceFooter || '',
        logoUrl: branding.logoUrl || '',
        contact,
        currencyCode: invoices.defaultCurrency || 'INR',
        showCertification: !!invoices.showCertification,
        theme: req.query?.theme === 'dark' ? 'dark' : 'light'
      };
      const html = buildHtml(vm);
      const pdf = await renderPdf(html, vm);
      const download = req.query.download === 'true';
      res.setHeader('Content-Type', 'application/pdf');
      if (download) res.setHeader('Content-Disposition', `attachment; filename="${vm.invoiceNumber}.pdf"`);
      res.send(pdf);
    } catch (error) {
      next(error);
    }
  }

  // Daily collection report
  async getDailyCollection(req, res, next) {
    try {
      const { date } = req.query;
      const targetDate = date ? new Date(date) : new Date();
      
      const start = new Date(targetDate);
      start.setHours(0, 0, 0, 0);
      
      const end = new Date(targetDate);
      end.setHours(23, 59, 59, 999);

      const collections = await Payment.aggregate([
        {
          $match: {
            shopId: req.shopId,
            createdAt: { $gte: start, $lte: end },
            type: { $ne: 'refund' }
          }
        },
        {
          $group: {
            _id: {
              method: '$method',
              type: '$type'
            },
            count: { $sum: 1 },
            amount: { $sum: '$amount' }
          }
        },
        {
          $group: {
            _id: '$_id.method',
            types: {
              $push: {
                type: '$_id.type',
                count: '$count',
                amount: '$amount'
              }
            },
            total: { $sum: '$amount' }
          }
        }
      ]);

      const totalCollection = collections.reduce((sum, c) => sum + c.total, 0);

      res.json(formatResponse(
        true,
        'Daily collection fetched successfully',
        {
          date: targetDate,
          totalCollection,
          byMethod: collections
        }
      ));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PaymentController();
