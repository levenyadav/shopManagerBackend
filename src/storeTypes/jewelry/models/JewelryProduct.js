const mongoose = require('mongoose');

const jewelryProductSchema = new mongoose.Schema({
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  type: { type: String, enum: ['gold', 'silver', 'platinum', 'diamond', 'gemstone'], required: true },
  code: { type: String, required: true },
  name: { type: String, required: true },
  category: String,
  description: String,
  images: [String],
  costPrice: { type: Number, default: 0 },
  sellingPrice: { type: Number, default: 0 },
  stock: {
    quantity: { type: Number, default: 0 },
    unit: { type: String, enum: ['grams', 'pieces', 'carats'], default: 'grams' },
    reorderLevel: { type: Number, default: 1 },
  },
  jewelry: {
    metalType: { type: String },
    purity: { type: String },
    grossWeight: { type: Number },
    netWeight: { type: Number },
    stoneWeight: { type: Number },
    wastagePercent: { type: Number },
    makingChargeType: { type: String, enum: ['per_gram', 'fixed', 'percentage'], default: 'per_gram' },
    makingChargeValue: { type: Number, default: 0 },
  },
  pricing: {
    useRealTimeRate: { type: Boolean, default: true },
    fixedRate: { type: Number },
    makingCharges: { type: Number, default: 0 },
    stoneCharges: { type: Number, default: 0 },
  },
  certification: {
    hallmarked: { type: Boolean, default: false },
    certificationNumber: String,
    certifiedBy: String,
  },
  supplier: {
    name: String,
    phone: String,
    email: String,
    lastPurchaseDate: Date,
  },
  tags: [String],
  statistics: {
    totalSold: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    lastSoldDate: Date,
  },
  // Online store fields
  onlineVisibility: { type: Boolean, default: false },
  featured: { type: Boolean, default: false },
  onlinePrice: { type: Number, default: 0 },
  onlineStock: { type: Number, default: 0 },
  displayOrder: { type: Number, default: 0 },
  heroMedia: [String],
  attributes: { type: mongoose.Schema.Types.Mixed },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

jewelryProductSchema.index({ shopId: 1, code: 1 }, { unique: true });
jewelryProductSchema.index({ shopId: 1, type: 1, isActive: 1 });

module.exports = mongoose.model('JewelryProduct', jewelryProductSchema);
