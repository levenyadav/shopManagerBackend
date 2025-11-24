const Product = require('../models/Product');
const { formatResponse, parsePagination, parseSort, ensureDir, buildPublicUrl, joinUploadPath, uploadsRelativePathFromUrl } = require('../utils/helpers');
const fs = require('fs');
const multer = require('multer');
const path = require('path');
const { MAX_FILE_SIZE, ALLOWED_FILE_TYPES } = require('../config/environment');

class ProductController {
  // Get all products with filters
  async getProducts(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { type, category, search, lowStock, sortBy } = req.query;
      const sort = parseSort(sortBy);

      // Build query
      const query = { shopId: req.shopId, isActive: true };
      
      if (type) {
        query.type = type;
      }
      
      if (category) {
        query.category = { $regex: category, $options: 'i' };
      }
      
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { code: { $regex: search, $options: 'i' } },
          { 'attributes.brand': { $regex: search, $options: 'i' } }
        ];
      }
      
      if (lowStock === 'true') {
        query.$expr = { $lte: ['$stock.quantity', '$stock.reorderLevel'] };
      }

      // Execute query
      const [products, total] = await Promise.all([
        Product.find(query)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .select('-__v'),
        Product.countDocuments(query)
      ]);

      res.json(formatResponse(
        true,
        'Products fetched successfully',
        products,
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

  // Get single product
  async getProduct(req, res, next) {
    try {
      const product = await Product.findOne({
        _id: req.params.id,
        shopId: req.shopId
      });

      if (!product) {
        return res.status(404).json(formatResponse(
          false,
          'Product not found'
        ));
      }

      res.json(formatResponse(
        true,
        'Product fetched successfully',
        product
      ));
    } catch (error) {
      next(error);
    }
  }

  // Create new product
  async createProduct(req, res, next) {
    try {
      // Check for duplicate code
      const existingProduct = await Product.findOne({
        shopId: req.shopId,
        code: req.body.code
      });

      if (existingProduct) {
        return res.status(400).json(formatResponse(
          false,
          'Product with this code already exists'
        ));
      }

      const product = await Product.create({
        ...req.body,
        shopId: req.shopId
      });

      res.status(201).json(formatResponse(
        true,
        'Product created successfully',
        product
      ));
    } catch (error) {
      next(error);
    }
  }

  // Update product
  async updateProduct(req, res, next) {
    try {
      // Don't allow code change
      delete req.body.code;
      delete req.body.type;

      const product = await Product.findOneAndUpdate(
        {
          _id: req.params.id,
          shopId: req.shopId
        },
        req.body,
        {
          new: true,
          runValidators: true
        }
      );

      if (!product) {
        return res.status(404).json(formatResponse(
          false,
          'Product not found'
        ));
      }

      res.json(formatResponse(
        true,
        'Product updated successfully',
        product
      ));
    } catch (error) {
      next(error);
    }
  }

  // Update product stock
  async updateStock(req, res, next) {
    try {
      const { quantity, type, notes } = req.body;
      
      const product = await Product.findOne({
        _id: req.params.id,
        shopId: req.shopId
      });

      if (!product) {
        return res.status(404).json(formatResponse(
          false,
          'Product not found'
        ));
      }

      let newQuantity;
      const prevQty = product.stock.quantity;
      switch(type) {
        case 'add':
          newQuantity = product.stock.quantity + quantity;
          break;
        case 'remove':
          newQuantity = Math.max(0, product.stock.quantity - quantity);
          break;
        case 'set':
          newQuantity = quantity;
          break;
        default:
          return res.status(400).json(formatResponse(
            false,
            'Invalid stock update type'
          ));
      }

      product.stock.quantity = newQuantity;
      await product.save();

      try {
        const InventoryTransaction = require('../models/InventoryTransaction');
        const change = (type === 'set') ? (newQuantity - prevQty) : (type === 'add' ? quantity : -quantity);
        await InventoryTransaction.create({
          shopId: req.shopId,
          productId: product._id,
          type,
          quantityChange: change,
          previousQuantity: prevQty,
          newQuantity,
          notes,
          userId: req.user?._id
        });
      } catch (_) {}

      res.json(formatResponse(
        true,
        'Stock updated successfully',
        product
      ));
    } catch (error) {
      next(error);
    }
  }

  // Update size-wise stock (for readymade items)
  async updateSizeStock(req, res, next) {
    try {
      const { size } = req.params;
      const { quantity, type } = req.body;
      
      const product = await Product.findOne({
        _id: req.params.id,
        shopId: req.shopId,
        type: 'readymade'
      });

      if (!product) {
        return res.status(404).json(formatResponse(
          false,
          'Product not found or not a readymade item'
        ));
      }

      const currentStock = product.stock.sizeWiseStock.get(size) || 0;
      let newQuantity;

      switch(type) {
        case 'add':
          newQuantity = currentStock + quantity;
          break;
        case 'remove':
          newQuantity = Math.max(0, currentStock - quantity);
          break;
        case 'set':
          newQuantity = quantity;
          break;
        default:
          return res.status(400).json(formatResponse(
            false,
            'Invalid stock update type'
          ));
      }

      product.stock.sizeWiseStock.set(size, newQuantity);
      
      // Update total stock
      product.stock.quantity = Array.from(product.stock.sizeWiseStock.values())
        .reduce((total, qty) => total + qty, 0);
      
      await product.save();

      try {
        const InventoryTransaction = require('../models/InventoryTransaction');
        const change = (type === 'set') ? (newQuantity - currentStock) : (type === 'add' ? quantity : -quantity);
        await InventoryTransaction.create({
          shopId: req.shopId,
          productId: product._id,
          type: 'size_adjust',
          quantityChange: change,
          previousQuantity: currentStock,
          newQuantity,
          size,
          userId: req.user?._id
        });
      } catch (_) {}

      res.json(formatResponse(
        true,
        'Size stock updated successfully',
        product
      ));
    } catch (error) {
      next(error);
    }
  }

  // Delete product (soft delete)
  async deleteProduct(req, res, next) {
    try {
      const product = await Product.findOneAndUpdate(
        {
          _id: req.params.id,
          shopId: req.shopId
        },
        {
          isActive: false
        },
        {
          new: true
        }
      );

      if (!product) {
        return res.status(404).json(formatResponse(
          false,
          'Product not found'
        ));
      }

      res.json(formatResponse(
        true,
        'Product deleted successfully'
      ));
    } catch (error) {
      next(error);
    }
  }

  // Get low stock products
  async getLowStock(req, res, next) {
    try {
      const products = await Product.find({
        shopId: req.shopId,
        isActive: true,
        $expr: { $lte: ['$stock.quantity', '$stock.reorderLevel'] }
      })
        .sort({ 'stock.quantity': 1 })
        .select('code name type stock');

      res.json(formatResponse(
        true,
        'Low stock products fetched successfully',
        products
      ));
    } catch (error) {
      next(error);
    }
  }

  // Get product statistics
  async getProductStats(req, res, next) {
    try {
      const stats = await Product.aggregate([
        {
          $match: {
            shopId: req.shopId,
            isActive: true
          }
        },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 },
            totalValue: {
              $sum: { $multiply: ['$stock.quantity', '$costPrice'] }
            },
            lowStockCount: {
              $sum: {
                $cond: [
                  { $lte: ['$stock.quantity', '$stock.reorderLevel'] },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]);

      const summary = {
        totalProducts: stats.reduce((sum, s) => sum + s.count, 0),
        totalValue: stats.reduce((sum, s) => sum + s.totalValue, 0),
        lowStockCount: stats.reduce((sum, s) => sum + s.lowStockCount, 0),
        byType: stats
      };

      res.json(formatResponse(
        true,
        'Product statistics fetched successfully',
        summary
      ));
    } catch (error) {
      next(error);
    }
  }

  // Upload product images
  async uploadImages(req, res, next) {
    try {
      const ProductModel = (req.shop?.storeType === 'jewelry')
        ? require('../storeTypes/jewelry/models/JewelryProduct')
        : require('../models/Product');
      const storage = multer.diskStorage({
        destination: (req2, file, cb) => {
          const dest = joinUploadPath('shops', req.shopId.toString(), 'products', req.params.id, 'images');
          ensureDir(dest);
          cb(null, dest);
        },
        filename: (req2, file, cb) => {
          const ext = path.extname(file.originalname).toLowerCase();
          const name = `img_${Date.now()}_${Math.round(Math.random()*1e6)}${ext}`;
          cb(null, name);
        }
      });
      const upload = multer({
        storage,
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: (req2, file, cb) => {
          if (ALLOWED_FILE_TYPES.includes(file.mimetype)) return cb(null, true);
          return cb(new Error('Invalid file type'));
        }
      }).array('images', 10);

      upload(req, res, async (err) => {
        if (err) return next(err);

        const files = req.files || [];
        if (files.length === 0) {
          return res.status(400).json(formatResponse(false, 'No files uploaded'));
        }

        const urls = files.map(f => buildPublicUrl(req, path.join('shops', req.shopId.toString(), 'products', req.params.id, 'images', f.filename)));

        const product = await ProductModel.findOne({ _id: req.params.id, shopId: req.shopId });
        if (!product) return res.status(404).json(formatResponse(false, 'Product not found'));

        const replace = req.query.replace === 'true';
        if (replace) {
          product.images = urls;
        } else {
          const set = new Set([...(product.images || []), ...urls]);
          product.images = Array.from(set);
        }
        await product.save();

        res.status(201).json(formatResponse(true, 'Images uploaded', { urls, product }));
      });
    } catch (error) { next(error); }
  }

  // Upload product hero media
  async uploadHeroMedia(req, res, next) {
    try {
      const ProductModel = (req.shop?.storeType === 'jewelry')
        ? require('../storeTypes/jewelry/models/JewelryProduct')
        : require('../models/Product');
      const storage = multer.diskStorage({
        destination: (req2, file, cb) => {
          const dest = joinUploadPath('shops', req.shopId.toString(), 'products', req.params.id, 'hero');
          ensureDir(dest);
          cb(null, dest);
        },
        filename: (req2, file, cb) => {
          const ext = path.extname(file.originalname).toLowerCase();
          const name = `hero_${Date.now()}_${Math.round(Math.random()*1e6)}${ext}`;
          cb(null, name);
        }
      });
      const upload = multer({
        storage,
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: (req2, file, cb) => {
          if (ALLOWED_FILE_TYPES.includes(file.mimetype)) return cb(null, true);
          return cb(new Error('Invalid file type'));
        }
      }).array('media', 10);

      upload(req, res, async (err) => {
        if (err) return next(err);

        const files = req.files || [];
        if (files.length === 0) {
          return res.status(400).json(formatResponse(false, 'No files uploaded'));
        }

        const urls = files.map(f => buildPublicUrl(req, path.join('shops', req.shopId.toString(), 'products', req.params.id, 'hero', f.filename)));

        const product = await ProductModel.findOne({ _id: req.params.id, shopId: req.shopId });
        if (!product) return res.status(404).json(formatResponse(false, 'Product not found'));

        const replace = req.query.replace === 'true';
        if (replace) {
          product.heroMedia = urls;
        } else {
          const set = new Set([...(product.heroMedia || []), ...urls]);
          product.heroMedia = Array.from(set);
        }
        await product.save();

        res.status(201).json(formatResponse(true, 'Hero media uploaded', { urls, product }));
      });
    } catch (error) { next(error); }
  }

  // Delete product images
  async deleteImages(req, res, next) {
    try {
      const ProductModel = (req.shop?.storeType === 'jewelry')
        ? require('../storeTypes/jewelry/models/JewelryProduct')
        : require('../models/Product');
      const urls = Array.isArray(req.body?.urls) ? req.body.urls : [];
      if (urls.length === 0) return res.status(400).json(formatResponse(false, 'No urls provided'));
      const product = await ProductModel.findOne({ _id: req.params.id, shopId: req.shopId });
      if (!product) return res.status(404).json(formatResponse(false, 'Product not found'));
      const toRemove = new Set(urls);
      product.images = (product.images || []).filter(u => !toRemove.has(u));
      await product.save();
      for (const u of urls) {
        const rel = uploadsRelativePathFromUrl(u);
        if (!rel) continue;
        const full = joinUploadPath(...rel.split('/'));
        try { fs.unlinkSync(full); } catch (_) {}
      }
      res.json(formatResponse(true, 'Images deleted', { remaining: product.images }));
    } catch (error) { next(error); }
  }

  // Delete product hero media
  async deleteHeroMedia(req, res, next) {
    try {
      const ProductModel = (req.shop?.storeType === 'jewelry')
        ? require('../storeTypes/jewelry/models/JewelryProduct')
        : require('../models/Product');
      const urls = Array.isArray(req.body?.urls) ? req.body.urls : [];
      if (urls.length === 0) return res.status(400).json(formatResponse(false, 'No urls provided'));
      const product = await ProductModel.findOne({ _id: req.params.id, shopId: req.shopId });
      if (!product) return res.status(404).json(formatResponse(false, 'Product not found'));
      const toRemove = new Set(urls);
      product.heroMedia = (product.heroMedia || []).filter(u => !toRemove.has(u));
      await product.save();
      for (const u of urls) {
        const rel = uploadsRelativePathFromUrl(u);
        if (!rel) continue;
        const full = joinUploadPath(...rel.split('/'));
        try { fs.unlinkSync(full); } catch (_) {}
      }
      res.json(formatResponse(true, 'Hero media deleted', { remaining: product.heroMedia }));
    } catch (error) { next(error); }
  }
}

module.exports = new ProductController();
