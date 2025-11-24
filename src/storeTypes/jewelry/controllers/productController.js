const JewelryProduct = require('../models/JewelryProduct');
const { formatResponse, parsePagination, parseSort } = require('../../../utils/helpers');

class JewelryProductController {
  async getProducts(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { type, category, search, lowStock, sortBy } = req.query;
      const sort = parseSort(sortBy);

      const query = { shopId: req.shopId, isActive: true };
      if (type) query.type = type;
      if (category) query.category = { $regex: category, $options: 'i' };
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { code: { $regex: search, $options: 'i' } },
        ];
      }
      if (lowStock === 'true') {
        query.$expr = { $lte: ['$stock.quantity', '$stock.reorderLevel'] };
      }

      const [products, total] = await Promise.all([
        JewelryProduct.find(query).sort(sort).skip(skip).limit(limit).select('-__v'),
        JewelryProduct.countDocuments(query),
      ]);

      res.json(formatResponse(true, 'Products fetched successfully', products, {
        page, limit, total, pages: Math.ceil(total / limit)
      }));
    } catch (err) { next(err); }
  }

  async getProduct(req, res, next) {
    try {
      const product = await JewelryProduct.findOne({ _id: req.params.id, shopId: req.shopId });
      if (!product) return res.status(404).json(formatResponse(false, 'Product not found'));
      res.json(formatResponse(true, 'Product fetched successfully', product));
    } catch (err) { next(err); }
  }

  async createProduct(req, res, next) {
    try {
      const existing = await JewelryProduct.findOne({ shopId: req.shopId, code: req.body.code });
      if (existing) return res.status(400).json(formatResponse(false, 'Product with this code already exists'));
      const product = await JewelryProduct.create({ ...req.body, shopId: req.shopId });
      res.status(201).json(formatResponse(true, 'Product created successfully', product));
    } catch (err) { next(err); }
  }

  async updateProduct(req, res, next) {
    try {
      delete req.body.code;
      delete req.body.type;
      const product = await JewelryProduct.findOneAndUpdate({ _id: req.params.id, shopId: req.shopId }, req.body, { new: true, runValidators: true });
      if (!product) return res.status(404).json(formatResponse(false, 'Product not found'));
      res.json(formatResponse(true, 'Product updated successfully', product));
    } catch (err) { next(err); }
  }

  async updateStock(req, res, next) {
    try {
      const { quantity, type } = req.body;
      const product = await JewelryProduct.findOne({ _id: req.params.id, shopId: req.shopId });
      if (!product) return res.status(404).json(formatResponse(false, 'Product not found'));

      let newQuantity;
      switch (type) {
        case 'add': newQuantity = product.stock.quantity + quantity; break;
        case 'remove': newQuantity = Math.max(0, product.stock.quantity - quantity); break;
        case 'set': newQuantity = quantity; break;
        default:
          return res.status(400).json(formatResponse(false, 'Invalid stock update type'));
      }

      product.stock.quantity = newQuantity;
      await product.save();
      res.json(formatResponse(true, 'Stock updated successfully', product));
    } catch (err) { next(err); }
  }

  async updateSizeStock(req, res) {
    return res.status(400).json(formatResponse(false, 'Size-wise stock not applicable for jewelry'));
  }

  async deleteProduct(req, res, next) {
    try {
      const product = await JewelryProduct.findOneAndUpdate({ _id: req.params.id, shopId: req.shopId }, { isActive: false }, { new: true });
      if (!product) return res.status(404).json(formatResponse(false, 'Product not found'));
      res.json(formatResponse(true, 'Product deleted successfully'));
    } catch (err) { next(err); }
  }

  async getLowStock(req, res, next) {
    try {
      const products = await JewelryProduct.find({ shopId: req.shopId, isActive: true, $expr: { $lte: ['$stock.quantity', '$stock.reorderLevel'] } })
        .sort({ 'stock.quantity': 1 })
        .select('code name type stock');
      res.json(formatResponse(true, 'Low stock products fetched successfully', products));
    } catch (err) { next(err); }
  }

  async getProductStats(req, res, next) {
    try {
      const stats = await JewelryProduct.aggregate([
        { $match: { shopId: req.shopId, isActive: true } },
        { $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalValue: { $sum: { $multiply: ['$stock.quantity', '$costPrice'] } },
          lowStockCount: { $sum: { $cond: [ { $lte: ['$stock.quantity', '$stock.reorderLevel'] }, 1, 0 ] } },
        } },
      ]);
      const summary = {
        totalProducts: stats.reduce((s, x) => s + x.count, 0),
        totalValue: stats.reduce((s, x) => s + x.totalValue, 0),
        lowStockCount: stats.reduce((s, x) => s + x.lowStockCount, 0),
        byType: stats,
      };
      res.json(formatResponse(true, 'Product statistics fetched successfully', summary));
    } catch (err) { next(err); }
  }
}

module.exports = new JewelryProductController();
