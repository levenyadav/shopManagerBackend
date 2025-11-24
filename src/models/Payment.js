const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  type: {
    type: String,
    enum: ['advance', 'partial', 'final', 'refund'],
    required: true
  },
  method: {
    type: String,
    enum: ['cash', 'upi', 'card', 'netbanking', 'cheque'],
    default: 'cash'
  },
  transactionId: String,
  receiptNumber: String,
  notes: String,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

paymentSchema.index({ shopId: 1, orderId: 1 });
paymentSchema.index({ shopId: 1, customerId: 1 });
paymentSchema.index({ shopId: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);