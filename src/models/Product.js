const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  type: {
    type: String,
    enum: ['fabric', 'readymade', 'material', 'accessory', 'service', 'package', 'subscription', 'addon'],
    required: true
  },
  code: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  category: String,
  description: String,
  
  // Common fields
  images: [String],
  costPrice: {
    type: Number,
    default: 0
  },
  sellingPrice: {
    type: Number,
    default: 0
  },
  
  // Inventory tracking
  stock: {
    quantity: {
      type: Number,
      default: 0
    },
    unit: {
      type: String,
      enum: ['pieces', 'meters', 'kg', 'yards'],
      default: 'pieces'
    },
    reorderLevel: {
      type: Number,
      default: 10
    },
    // For size-based products (readymade)
    sizeWiseStock: {
      type: Map,
      of: Number,
      default: {}
    }
  },
  
  // Product attributes
  attributes: {
    color: String,
    pattern: String,
    material: String,
    brand: String,
    sizes: [String],
    weight: Number,
    // Service metadata
    duration: String,
    deliverables: [String],
    techStack: [String],
    teamSize: Number,
    recurringType: String
  },
  
  supplier: {
    name: String,
    phone: String,
    email: String,
    lastPurchaseDate: Date
  },
  
  tags: [String],
  
  statistics: {
    totalSold: {
      type: Number,
      default: 0
    },
    totalRevenue: {
      type: Number,
      default: 0
    },
    lastSoldDate: Date
  },

  isActive: {
    type: Boolean,
    default: true
  },
  onlineVisibility: { type: Boolean, default: false },
  featured: { type: Boolean, default: false },
  onlinePrice: { type: Number },
  onlineStock: { type: Number },
  displayOrder: { type: Number, default: 0 },
  heroMedia: [String]
}, {
  timestamps: true
});

productSchema.index({ shopId: 1, code: 1 }, { unique: true });
productSchema.index({ shopId: 1, type: 1, isActive: 1 });
productSchema.index({ shopId: 1, name: 'text' });
productSchema.index({ shopId: 1, tags: 1 });
productSchema.index({ shopId: 1, 'stock.quantity': 1 });

module.exports = mongoose.model('Product', productSchema);
