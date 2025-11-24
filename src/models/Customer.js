const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  alternatePhone: String,
  email: String,
  address: {
    street: String,
    area: String,
    city: String,
    pincode: String
  },
  dateOfBirth: Date,
  anniversaryDate: Date,
  measurements: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  preferences: {
    fabricTypes: [String],
    colors: [String],
    styles: [String],
    notes: String
  },
  tags: [String],
  statistics: {
    totalOrders: {
      type: Number,
      default: 0
    },
    totalSpent: {
      type: Number,
      default: 0
    },
    lastOrderDate: Date
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

customerSchema.index({ shopId: 1, phone: 1 }, { unique: true });
customerSchema.index({ shopId: 1, name: 'text' });
customerSchema.index({ shopId: 1, tags: 1 });
customerSchema.index({ shopId: 1, isActive: 1 });

module.exports = mongoose.model('Customer', customerSchema);