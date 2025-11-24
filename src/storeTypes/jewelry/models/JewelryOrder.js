const mongoose = require('mongoose');

const jewelryOrderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'JewelryProduct' },
  type: { type: String, enum: ['custom', 'readymade', 'repair'], required: true },
  name: String,
  description: String,
  quantity: { type: Number, default: 1 },
  jewelry: {
    metalType: String,
    purity: String,
    grossWeight: Number,
    netWeight: Number,
    stoneWeight: Number,
    metalRate: Number,
    makingCost: Number,
    stoneCost: Number,
    wastageCharges: Number,
    hallmarkCharges: Number,
  },
  design: {
    designImages: [String],
    referenceImage: String,
    customization: String,
  },
  price: { type: Number, required: true },
  packaging: {
    rate: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
    custom: { type: Boolean, default: false }
  },
  status: { type: String, enum: ['pending', 'design', 'making', 'stone_setting', 'polish', 'ready', 'delivered'], default: 'pending' },
});

const jewelryOrderSchema = new mongoose.Schema({
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  orderNumber: { type: String, required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  items: [jewelryOrderItemSchema],
  packaging: {
    mode: { type: String, enum: ['per_item','bulk'] },
    rate: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
    notes: String,
    custom: { type: Boolean, default: false }
  },
  totalAmount: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  balanceAmount: { type: Number, default: 0 },
  status: { type: String, enum: ['pending', 'in_progress', 'ready', 'delivered', 'cancelled'], default: 'pending' },
  priority: { type: String, enum: ['normal', 'urgent'], default: 'normal' },
  deliveryDate: { type: Date, required: true },
  actualDeliveryDate: Date,
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: String,
  statusHistory: [{ status: String, date: Date, updatedBy: mongoose.Schema.Types.ObjectId, notes: String }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

jewelryOrderSchema.index({ shopId: 1, orderNumber: 1 }, { unique: true });
jewelryOrderSchema.index({ shopId: 1, customerId: 1 });

jewelryOrderSchema.pre('save', function(next) {
  this.balanceAmount = this.totalAmount - this.paidAmount;
  next();
});

module.exports = mongoose.model('JewelryOrder', jewelryOrderSchema);
