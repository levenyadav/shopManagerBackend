const Shop = require('../models/Shop');
const Product = require('../models/Product');
const multer = require('multer');
const path = require('path');
const { ensureDir, buildPublicUrl, joinUploadPath, formatResponse, uploadsRelativePathFromUrl } = require('../utils/helpers');
const fs = require('fs');
const { MAX_FILE_SIZE, ALLOWED_FILE_TYPES } = require('../config/environment');

class StoreBuilderController {
  async status(req, res, next) {
    try {
      const shop = await Shop.findById(req.shopId).select('storeConfig');
      const online = shop.storeConfig?.storeSettings?.onlineStore || {};
      res.json({ success: true, message: 'Store builder status', data: online });
    } catch (err) { next(err); }
  }

  async initialize(req, res, next) {
    try {
      const { themeId } = req.body;
      const shop = await Shop.findById(req.shopId).select('storeConfig');
      const online = shop.storeConfig.storeSettings.onlineStore || {};
      online.enabled = true;
      online.status = 'draft';
      online.themeId = themeId || online.themeId;
      shop.storeConfig.storeSettings.onlineStore = online;
      shop.markModified('storeConfig');
      await shop.save();
      res.json({ success: true, message: 'Store initialized', data: online });
    } catch (err) { next(err); }
  }

  async updateConfig(req, res, next) {
    try {
      const payload = req.body || {};
      const shop = await Shop.findById(req.shopId).select('storeConfig');
      const current = shop.storeConfig.storeSettings.onlineStore || {};
      shop.storeConfig.storeSettings.onlineStore = { ...current, ...payload, customizations: { ...(current.customizations || {}), ...(payload.customizations || {}) } };
      shop.markModified('storeConfig');
      await shop.save();
      res.json({ success: true, message: 'Store config updated', data: shop.storeConfig.storeSettings.onlineStore });
    } catch (err) { next(err); }
  }

  async publish(req, res, next) {
    try {
      const shop = await Shop.findById(req.shopId).select('storeConfig');
      const online = shop.storeConfig.storeSettings.onlineStore || {};
      online.status = 'published';
      online.publishedAt = new Date();
      online.lastPublishedAt = new Date();
      shop.storeConfig.storeSettings.onlineStore = online;
      shop.markModified('storeConfig');
      await shop.save();
      res.json({ success: true, message: 'Store published', data: online });
    } catch (err) { next(err); }
  }

  async unpublish(req, res, next) {
    try {
      const shop = await Shop.findById(req.shopId).select('storeConfig');
      const online = shop.storeConfig.storeSettings.onlineStore || {};
      online.status = 'suspended';
      shop.storeConfig.storeSettings.onlineStore = online;
      shop.markModified('storeConfig');
      await shop.save();
      res.json({ success: true, message: 'Store unpublished', data: online });
    } catch (err) { next(err); }
  }

  async listProducts(req, res, next) {
    try {
      const ProductModel = (req.shop?.storeType === 'jewelry')
        ? require('../storeTypes/jewelry/models/JewelryProduct')
        : Product;
      const products = await ProductModel.find({ shopId: req.shopId }).select('name code onlineVisibility featured onlinePrice onlineStock displayOrder images');
      res.json({ success: true, message: 'Products fetched', data: products });
    } catch (err) { next(err); }
  }

  async setVisibility(req, res, next) {
    try {
      const { enabled } = req.body;
      const ProductModel = (req.shop?.storeType === 'jewelry')
        ? require('../storeTypes/jewelry/models/JewelryProduct')
        : Product;
      const product = await ProductModel.findOneAndUpdate({ _id: req.params.id, shopId: req.shopId }, { onlineVisibility: !!enabled }, { new: true });
      res.json({ success: true, message: 'Visibility updated', data: product });
    } catch (err) { next(err); }
  }

  async updateOnlineConfig(req, res, next) {
    try {
      const updates = { onlinePrice: req.body.onlinePrice, onlineStock: req.body.onlineStock, displayOrder: req.body.displayOrder, featured: req.body.featured, heroMedia: req.body.heroMedia };
      const ProductModel = (req.shop?.storeType === 'jewelry')
        ? require('../storeTypes/jewelry/models/JewelryProduct')
        : Product;
      const product = await ProductModel.findOneAndUpdate({ _id: req.params.id, shopId: req.shopId }, updates, { new: true });
      res.json({ success: true, message: 'Online config updated', data: product });
    } catch (err) { next(err); }
  }

  async checkSubdomain(req, res, next) {
    try {
      const { subdomain } = req.body;
      const exists = await Shop.countDocuments({ 'storeConfig.storeSettings.onlineStore.subdomain': subdomain });
      res.json({ success: true, message: 'Subdomain check', data: { available: exists === 0 } });
    } catch (err) { next(err); }
  }

  async setSubdomain(req, res, next) {
    try {
      const { subdomain } = req.body;
      const shop = await Shop.findById(req.shopId).select('storeConfig');
      shop.storeConfig.storeSettings.onlineStore.subdomain = subdomain;
      shop.markModified('storeConfig');
      await shop.save();
      res.json({ success: true, message: 'Subdomain set', data: { subdomain } });
    } catch (err) { next(err); }
  }

  async uploadLogo(req, res, next) {
    try {
      const storage = multer.diskStorage({
        destination: (req2, file, cb) => {
          const dest = joinUploadPath('shops', req.shopId.toString(), 'branding');
          ensureDir(dest);
          cb(null, dest);
        },
        filename: (req2, file, cb) => {
          const ext = path.extname(file.originalname).toLowerCase();
          cb(null, `logo_${Date.now()}${ext}`);
        }
      });
      const upload = multer({
        storage,
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: (req2, file, cb) => {
          if (ALLOWED_FILE_TYPES.includes(file.mimetype)) return cb(null, true);
          return cb(new Error('Invalid file type'));
        }
      }).single('file');

      upload(req, res, async (err) => {
        if (err) return next(err);
        if (!req.file) return res.status(400).json(formatResponse(false, 'No file uploaded'));

        const url = buildPublicUrl(req, path.join('shops', req.shopId.toString(), 'branding', req.file.filename));
        const shop = await Shop.findById(req.shopId).select('storeConfig');
        const online = shop.storeConfig.storeSettings.onlineStore || {};
        online.customizations = online.customizations || {};
        online.customizations.branding = online.customizations.branding || {};
        online.customizations.branding.logoUrl = url;
        shop.storeConfig.storeSettings.onlineStore = online;
        shop.markModified('storeConfig');
        await shop.save();

        res.status(201).json(formatResponse(true, 'Logo uploaded', { url }));
      });
    } catch (error) { next(error); }
  }

  async uploadFavicon(req, res, next) {
    try {
      const storage = multer.diskStorage({
        destination: (req2, file, cb) => {
          const dest = joinUploadPath('shops', req.shopId.toString(), 'branding');
          ensureDir(dest);
          cb(null, dest);
        },
        filename: (req2, file, cb) => {
          const ext = path.extname(file.originalname).toLowerCase();
          cb(null, `favicon_${Date.now()}${ext}`);
        }
      });
      const upload = multer({
        storage,
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: (req2, file, cb) => {
          if (ALLOWED_FILE_TYPES.includes(file.mimetype)) return cb(null, true);
          return cb(new Error('Invalid file type'));
        }
      }).single('file');

      upload(req, res, async (err) => {
        if (err) return next(err);
        if (!req.file) return res.status(400).json(formatResponse(false, 'No file uploaded'));

        const url = buildPublicUrl(req, path.join('shops', req.shopId.toString(), 'branding', req.file.filename));
        const shop = await Shop.findById(req.shopId).select('storeConfig');
        const online = shop.storeConfig.storeSettings.onlineStore || {};
        online.customizations = online.customizations || {};
        online.customizations.branding = online.customizations.branding || {};
        online.customizations.branding.faviconUrl = url;
        shop.storeConfig.storeSettings.onlineStore = online;
        shop.markModified('storeConfig');
        await shop.save();

        res.status(201).json(formatResponse(true, 'Favicon uploaded', { url }));
      });
    } catch (error) { next(error); }
  }

  async deleteLogo(req, res, next) {
    try {
      const shop = await Shop.findById(req.shopId).select('storeConfig');
      const online = shop.storeConfig?.storeSettings?.onlineStore || {};
      const branding = online.customizations?.branding || {};
      const url = branding.logoUrl;
      if (url) {
        const rel = uploadsRelativePathFromUrl(url);
        if (rel) {
          const full = joinUploadPath(...rel.split('/'));
          try { fs.unlinkSync(full); } catch (_) {}
        }
      }
      online.customizations = online.customizations || {};
      online.customizations.branding = online.customizations.branding || {};
      online.customizations.branding.logoUrl = '';
      shop.storeConfig.storeSettings.onlineStore = online;
      await shop.save();
      res.json(formatResponse(true, 'Logo deleted'));
    } catch (err) { next(err); }
  }

  async deleteFavicon(req, res, next) {
    try {
      const shop = await Shop.findById(req.shopId).select('storeConfig');
      const online = shop.storeConfig?.storeSettings?.onlineStore || {};
      const branding = online.customizations?.branding || {};
      const url = branding.faviconUrl;
      if (url) {
        const rel = uploadsRelativePathFromUrl(url);
        if (rel) {
          const full = joinUploadPath(...rel.split('/'));
          try { fs.unlinkSync(full); } catch (_) {}
        }
      }
      online.customizations = online.customizations || {};
      online.customizations.branding = online.customizations.branding || {};
      online.customizations.branding.faviconUrl = '';
      shop.storeConfig.storeSettings.onlineStore = online;
      await shop.save();
      res.json(formatResponse(true, 'Favicon deleted'));
    } catch (err) { next(err); }
  }
}

module.exports = new StoreBuilderController();
