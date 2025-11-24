const Product = require('../models/Product');
const JewelryProduct = require('../storeTypes/jewelry/models/JewelryProduct');
const { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } = require('../config/environment');

const getStoreInfo = async (shop) => {
  const online = shop.storeConfig?.storeSettings?.onlineStore || {};
  return {
    name: shop.name,
    storeType: shop.storeType,
    branding: online.customizations?.branding || {},
    layout: online.customizations?.layout || 'default',
    sections: online.customizations?.sections || [],
    seo: online.seo || {},
    policies: online.policies || {},
    social: online.social || {}
  };
};

const listProducts = async (shop, query = {}) => {
  const ProductModel = shop.storeType === 'jewelry' ? JewelryProduct : Product;
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  const skip = (page - 1) * limit;

  const baseQuery = { shopId: shop._id, isActive: true, onlineVisibility: true };
  if (query.category) baseQuery.category = { $regex: query.category, $options: 'i' };
  if (query.search) {
    baseQuery.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } },
      { code: { $regex: query.search, $options: 'i' } }
    ];
  }
  const priceField = 'onlinePrice';
  const minPrice = query.minPrice ? Number(query.minPrice) : undefined;
  const maxPrice = query.maxPrice ? Number(query.maxPrice) : undefined;
  if (minPrice !== undefined || maxPrice !== undefined) {
    const range = {};
    if (minPrice !== undefined) range.$gte = minPrice;
    if (maxPrice !== undefined) range.$lte = maxPrice;
    baseQuery[priceField] = range;
  }

  const [itemsRaw, total] = await Promise.all([
    ProductModel.find(baseQuery)
      .sort({ featured: -1, displayOrder: 1, name: 1 })
      .skip(skip)
      .limit(limit)
      .select('-__v')
      .lean(),
    ProductModel.countDocuments(baseQuery)
  ]);

  const items = itemsRaw.map(p => ({
    id: p._id,
    code: p.code,
    name: p.name,
    price: p.onlinePrice ?? p.sellingPrice,
    images: p.images || [],
    featured: p.featured || false,
    heroMedia: p.heroMedia || [],
    attributes: p.attributes || {}
  }));

  return {
    items,
    meta: { page, limit, total, pages: Math.ceil(total / limit) }
  };
};

module.exports = { getStoreInfo, listProducts };
