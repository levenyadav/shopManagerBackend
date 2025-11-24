const express = require('express');
const router = express.Router();
const { protect, authorize, checkPermission } = require('../middleware/auth');
const shopContext = require('../middleware/shopContext');
const { validate, authValidation, paymentValidation, settingsValidation, storeBuilderValidation } = require('../utils/validators');
const storeTypeRegistry = require('../storeTypes/registry');

const dynamicValidate = (resolver) => {
  return (req, res, next) => {
    try {
      const storeType = req.shop?.storeType || 'boutique';
      const validators = storeTypeRegistry.getValidators(storeType);
      const schema = resolver(validators);
      if (!schema) return next();
      return validate(schema)(req, res, next);
    } catch (err) {
      next(err);
    }
  };
};

const useController = (domain, method) => {
  return (req, res, next) => {
    try {
      const storeType = req.shop?.storeType || 'boutique';
      const controller = storeTypeRegistry.getController(storeType, domain);
      return controller[method](req, res, next);
    } catch (err) {
      next(err);
    }
  };
};

// Import controllers
const authController = require('../controllers/authController');
const paymentController = require('../controllers/paymentController');
const exportController = require('../controllers/exportController');
const importController = require('../controllers/importController');
const backupController = require('../controllers/backupController');
const storeBuilderController = require('../controllers/storeBuilderController');
const storefrontController = require('../controllers/storefrontController');
const domainStoreResolver = require('../middleware/domainStoreResolver');

// Public routes
router.post('/auth/register', validate(authValidation.register), authController.register);
router.post('/auth/login', validate(authValidation.login), authController.login);
router.post('/auth/refresh', authController.refreshToken);
router.post('/auth/send-otp', authController.sendOtp);
router.post('/auth/verify-otp', authController.verifyOtp);
router.post('/auth/reset-password', authController.resetPassword);

// Public storefront routes
router.use(domainStoreResolver);
router.get('/storefront', storefrontController.getStore);
router.get('/storefront/products', storefrontController.getProducts);
router.get('/storefront/products/:id', storefrontController.getProduct);
router.post('/storefront/orders', storefrontController.createOrder);

// Protected routes - require authentication
router.use(protect);

// Auth routes (protected)
router.get('/auth/me', authController.getMe);
router.post('/auth/change-password', validate(authValidation.changePassword), authController.changePassword);
router.post('/auth/logout', authController.logout);

// Apply shop context for all routes below
router.use(shopContext);

// Customer routes
router.route('/customers')
  .get(checkPermission('view_customers'), useController('customer', 'getCustomers'))
  .post(
    checkPermission('create_customers'),
    dynamicValidate(v => v.customerValidation.create),
    useController('customer', 'createCustomer')
  );

router.get('/customers/search', checkPermission('view_customers'), useController('customer', 'searchCustomers'));

router.route('/customers/:id')
  .get(checkPermission('view_customers'), useController('customer', 'getCustomer'))
  .put(
    checkPermission('edit_customers'),
    dynamicValidate(v => v.customerValidation.update),
    useController('customer', 'updateCustomer')
  )
  .delete(checkPermission('delete_customers'), useController('customer', 'deleteCustomer'));

router.put('/customers/:id/measurements/:type', checkPermission('edit_customers'), useController('customer', 'updateMeasurements'));
router.get('/customers/:id/stats', checkPermission('view_customers'), useController('customer', 'getCustomerStats'));

// Product/Inventory routes
router.route('/products')
  .get(checkPermission('view_inventory'), useController('product', 'getProducts'))
  .post(
    checkPermission('manage_inventory'),
    dynamicValidate(v => v.productValidation.create),
    useController('product', 'createProduct')
  );

router.get('/products/low-stock', checkPermission('view_inventory'), useController('product', 'getLowStock'));
router.get('/products/stats', checkPermission('view_inventory'), useController('product', 'getProductStats'));

router.route('/products/:id')
  .get(checkPermission('view_inventory'), useController('product', 'getProduct'))
  .put(
    checkPermission('manage_inventory'),
    dynamicValidate(v => v.productValidation.update),
    useController('product', 'updateProduct')
  )
  .delete(checkPermission('manage_inventory'), useController('product', 'deleteProduct'));

router.put('/products/:id/stock', checkPermission('manage_inventory'), dynamicValidate(v => v.productValidation.updateStock), useController('product', 'updateStock'));
router.put('/products/:id/stock/:size', checkPermission('manage_inventory'), useController('product', 'updateSizeStock'));
router.post('/products/:id/images/upload', checkPermission('manage_inventory'), (req, res, next) => require('../controllers/productController').uploadImages(req, res, next));
router.post('/products/:id/hero-media/upload', checkPermission('manage_inventory'), (req, res, next) => require('../controllers/productController').uploadHeroMedia(req, res, next));
router.delete('/products/:id/images', checkPermission('manage_inventory'), (req, res, next) => require('../controllers/productController').deleteImages(req, res, next));
router.delete('/products/:id/hero-media', checkPermission('manage_inventory'), (req, res, next) => require('../controllers/productController').deleteHeroMedia(req, res, next));

// Order routes
router.route('/orders')
  .get(checkPermission('view_orders'), useController('order', 'getOrders'))
  .post(
    checkPermission('create_orders'),
    dynamicValidate(v => v.orderValidation.create),
    useController('order', 'createOrder')
  );

router.get('/orders/today', checkPermission('view_orders'), useController('order', 'getTodaysOrders'));
router.get('/orders/pending', checkPermission('view_orders'), useController('order', 'getPendingOrders'));

router.route('/orders/:id')
  .get(checkPermission('view_orders'), useController('order', 'getOrder'))
  .put(
    checkPermission('edit_orders'),
    dynamicValidate(v => v.orderValidation.update),
    useController('order', 'updateOrder')
  )
  .delete(checkPermission('delete_orders'), useController('order', 'deleteOrder'));

router.put('/orders/:id/status', checkPermission('edit_orders'), dynamicValidate(v => v.orderValidation.updateStatus), useController('order', 'updateOrderStatus'));

// Payment routes
router.route('/payments')
  .get(checkPermission('view_orders'), paymentController.getPayments)
  .post(checkPermission('edit_orders'), validate(paymentValidation.create), paymentController.createPayment);

router.get('/payments/pending', checkPermission('view_orders'), paymentController.getPendingPayments);
router.get('/payments/summary', checkPermission('view_reports'), paymentController.getPaymentSummary);
router.get('/payments/daily', checkPermission('view_reports'), paymentController.getDailyCollection);

router.route('/payments/:id')
  .get(checkPermission('view_orders'), paymentController.getPayment);

router.get('/payments/:id/invoice', checkPermission('view_orders'), paymentController.generateInvoice);
router.get('/payments/:id/invoice.pdf', checkPermission('view_orders'), paymentController.generateInvoicePdf);
router.get('/inventory-transactions', checkPermission('view_inventory'), (req, res, next) => require('../controllers/inventoryController').getTransactions(req, res, next));

// Report routes
router.get('/reports/dashboard', checkPermission('view_reports'), async (req, res) => {
  try {
    // Use UTC dates for consistency
    const now = new Date();
    const todayStart = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      0, 0, 0, 0
    ));
    const todayEnd = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      23, 59, 59, 999
    ));

    const OrderModel = (req.shop?.storeType === 'jewelry')
      ? require('../storeTypes/jewelry/models/JewelryOrder')
      : require('../models/Order');
    const ProductModel = (req.shop?.storeType === 'jewelry')
      ? require('../storeTypes/jewelry/models/JewelryProduct')
      : require('../models/Product');
    const mongoose = require('mongoose');

    // Convert shopId to ObjectId if it's a string
    const shopIdObj = typeof req.shopId === 'string' 
      ? new mongoose.Types.ObjectId(req.shopId) 
      : req.shopId;

    const Payment = require('../models/Payment');
    const [orderStats, lowStockCount, totalProducts, paymentStats, recentOrders] = await Promise.all([
      OrderModel.aggregate([
        { $match: { shopId: shopIdObj } },
        {
          $facet: {
            todaysOrders: [
              { $match: { createdAt: { $gte: todayStart, $lte: todayEnd } } },
              { $count: "count" }
            ],
            pendingDeliveries: [
              { $match: { deliveryDate: { $lte: todayEnd }, status: { $nin: ['delivered', 'cancelled'] } } },
              { $count: "count" }
            ],
            totals: [
              { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" }, totalPaid: { $sum: "$paidAmount" }, totalPending: { $sum: "$balanceAmount" }, totalOrders: { $sum: 1 } } }
            ]
          }
        }
      ]),
      ProductModel.countDocuments({ shopId: req.shopId, $expr: { $lte: ["$stock.quantity", "$stock.reorderLevel"] } }),
      ProductModel.countDocuments({ shopId: req.shopId }),
      Payment.aggregate([
        { $match: { shopId: shopIdObj, type: { $ne: 'refund' } } },
        { $group: { _id: "$method", count: { $sum: 1 }, total: { $sum: "$amount" } } }
      ]),
      OrderModel.find({ shopId: req.shopId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('orderNumber totalAmount status deliveryDate createdAt customerId')
        .populate('customerId', 'name phone')
    ]);

    const stats = orderStats[0];
    const totals = stats.totals[0] || { totalRevenue: 0, totalPaid: 0, totalPending: 0, totalOrders: 0 };
    const paymentsSummary = {
      totalReceived: paymentStats.reduce((sum, p) => sum + p.total, 0),
      byMethod: paymentStats.map(p => ({ method: p._id, count: p.count, total: p.total }))
    };
    const recentOrdersData = recentOrders.map(o => ({
      id: o._id,
      orderNumber: o.orderNumber,
      totalAmount: o.totalAmount,
      status: o.status,
      deliveryDate: o.deliveryDate,
      createdAt: o.createdAt,
      customer: o.customerId ? { id: o.customerId._id, name: o.customerId.name, phone: o.customerId.phone } : null
    }));

    res.json({
      success: true,
      message: 'Dashboard stats',
      data: {
        store: {
          id: req.shop?._id || req.user?.shopId?._id,
          name: req.shop?.name || req.user?.shopId?.name,
          storeType: req.shop?.storeType || 'boutique'
        },
        overview: {
          orders: {
            total: totals.totalOrders || 0,
            todays: stats.todaysOrders[0]?.count || 0,
            pendingDeliveries: stats.pendingDeliveries[0]?.count || 0,
            revenue: totals.totalRevenue || 0,
            paidAmount: totals.totalPaid || 0,
            pendingAmount: totals.totalPending || 0
          },
          payments: paymentsSummary,
          inventory: {
            lowStockItems: lowStockCount,
            totalProducts
          }
        },
        recent: {
          orders: recentOrdersData
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message
    });
  }
});

const settingsController = require('../controllers/settingsController');
router.route('/settings')
  .get(settingsController.get)
  .put(authorize('owner','manager'), validate(settingsValidation.update), settingsController.update);

module.exports = router;
const requireFeature = (featureKey) => {
  return (req, res, next) => {
    const enabled = req.shop?.storeConfig?.features?.[featureKey];
    if (!enabled) {
      return res.status(404).json({ success: false, message: 'Feature not available' });
    }
    next();
  };
};
// Jewelry: metal rate routes
router.route('/metal-rates')
  .get(checkPermission('view_inventory'), requireFeature('enableRealTimeRates'), useController('metalRate', 'list'))
  .post(
    checkPermission('manage_inventory'),
    requireFeature('enableRealTimeRates'),
    dynamicValidate(v => v.metalRateValidation?.create),
    useController('metalRate', 'create')
  );

router.get('/metal-rates/latest', checkPermission('view_inventory'), requireFeature('enableRealTimeRates'), useController('metalRate', 'latest'));
// Exports
router.get('/exports/customers.csv', authorize('owner','manager'), exportController.exportCustomersCSV);
router.get('/exports/orders.csv', authorize('owner','manager'), exportController.exportOrdersCSV);
router.get('/exports/payments.csv', authorize('owner','manager'), exportController.exportPaymentsCSV);

// Imports
router.post('/imports/customers', authorize('owner','manager'), importController.importCustomers);
router.post('/imports/products', authorize('owner','manager'), importController.importProducts);
router.post('/imports/orders', authorize('owner','manager'), importController.importOrdersJSON);
router.post('/imports/payments', authorize('owner','manager'), importController.importPaymentsJSON);

// Backup/Restore
router.get('/backup', authorize('owner'), backupController.backupShopData);
router.post('/restore', authorize('owner'), backupController.restoreShopData);
// Store Builder (dashboard)
router.get('/store-builder/status', authorize('owner','manager'), storeBuilderController.status);
router.post('/store-builder/initialize', authorize('owner','manager'), validate(storeBuilderValidation.initialize), storeBuilderController.initialize);
router.put('/store-builder/config', authorize('owner','manager'), validate(storeBuilderValidation.updateConfig), storeBuilderController.updateConfig);
router.post('/store-builder/publish', authorize('owner','manager'), storeBuilderController.publish);
router.post('/store-builder/unpublish', authorize('owner','manager'), storeBuilderController.unpublish);
router.get('/store-builder/products', authorize('owner','manager'), storeBuilderController.listProducts);
router.put('/store-builder/products/:id/visibility', authorize('owner','manager'), validate(storeBuilderValidation.setVisibility), storeBuilderController.setVisibility);
router.put('/store-builder/products/:id/online-config', authorize('owner','manager'), validate(storeBuilderValidation.updateOnlineConfig), storeBuilderController.updateOnlineConfig);
router.post('/store-builder/branding/logo/upload', authorize('owner','manager'), (req, res, next) => require('../controllers/storeBuilderController').uploadLogo(req, res, next));
router.post('/store-builder/branding/favicon/upload', authorize('owner','manager'), (req, res, next) => require('../controllers/storeBuilderController').uploadFavicon(req, res, next));
router.delete('/store-builder/branding/logo', authorize('owner','manager'), (req, res, next) => require('../controllers/storeBuilderController').deleteLogo(req, res, next));
router.delete('/store-builder/branding/favicon', authorize('owner','manager'), (req, res, next) => require('../controllers/storeBuilderController').deleteFavicon(req, res, next));
router.post('/store-builder/domain/check-subdomain', authorize('owner','manager'), validate(storeBuilderValidation.checkSubdomain), storeBuilderController.checkSubdomain);
router.put('/store-builder/domain/subdomain', authorize('owner','manager'), validate(storeBuilderValidation.setSubdomain), storeBuilderController.setSubdomain);
