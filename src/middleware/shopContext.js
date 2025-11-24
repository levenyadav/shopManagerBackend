const Shop = require('../models/Shop');

const shopContext = async (req, res, next) => {
  if (!req.shopId) {
    return res.status(403).json({
      success: false,
      message: 'Shop context not found'
    });
  }

  try {
    req.filter = { shopId: req.shopId };
    const shop = await Shop.findById(req.shopId)
      .select('storeType storeConfig settings subscription isActive')
      .lean();

    if (!shop || shop.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Shop is inactive or not found'
      });
    }

    req.shop = shop;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = shopContext;
