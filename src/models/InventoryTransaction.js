const mongoose = require('mongoose');

const inventoryTransactionSchema = new mongoose.Schema({
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  type: { type: String, enum: ['add','remove','set','size_adjust'], required: true },
  quantityChange: { type: Number, required: true },
  previousQuantity: { type: Number },
  newQuantity: { type: Number },
  size: { type: String },
  notes: { type: String },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

inventoryTransactionSchema.index({ shopId: 1, productId: 1, timestamp: -1 });

module.exports = mongoose.model('InventoryTransaction', inventoryTransactionSchema);
