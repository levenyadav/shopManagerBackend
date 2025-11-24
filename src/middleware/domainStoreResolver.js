const Shop = require('../models/Shop');

module.exports = async (req, res, next) => {
  try {
    // Allow dev override via header or query (useful on localhost where Host cannot be set by browser)
    const devOverride = (process.env.NODE_ENV !== 'production') ? (req.headers['x-public-host'] || req.query.__host) : null;
    const rawHost = devOverride || req.headers.host || '';
    const host = String(rawHost).toLowerCase().replace(/:\d+$/, '');
    if (!host) return next();
    const shop = await Shop.findOne({
      $or: [
        { 'storeConfig.storeSettings.onlineStore.subdomain': host },
        { 'storeConfig.storeSettings.onlineStore.customDomain': host }
      ],
      isActive: true
    }).select('name storeType storeConfig').lean();
    if (shop) req.publicShop = shop;
    next();
  } catch (err) { next(err); }
};
