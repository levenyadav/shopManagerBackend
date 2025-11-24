const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  },
  type: {
    type: String,
    enum: ['custom', 'readymade', 'alteration'],
    required: true
  },
  name: String,
  description: String,
  quantity: {
    type: Number,
    default: 1
  },
  size: String,
  measurements: mongoose.Schema.Types.Mixed,
  designImages: [String],
  specialInstructions: String,
  price: {
    type: Number,
    required: true
  },
  packaging: {
    rate: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
    custom: { type: Boolean, default: false }
  },
  status: {
    type: String,
    enum: ['pending', 'cutting', 'stitching', 'ready', 'delivered'],
    default: 'pending'
  }
});

const orderSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  orderNumber: {
    type: String,
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  items: [orderItemSchema],
  orderType: {
    type: String,
    enum: ['custom', 'readymade', 'alteration', 'repair', 'fixed-price', 'hourly', 'retainer', 'support'],
  },
  packaging: {
    mode: { type: String, enum: ['per_item','bulk'] },
    rate: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
    notes: String,
    custom: { type: Boolean, default: false }
  },
  totalAmount: {
    type: Number,
    required: true
  },
  paidAmount: {
    type: Number,
    default: 0
  },
  balanceAmount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'ready', 'delivered', 'cancelled'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['normal', 'urgent'],
    default: 'normal'
  },
  deliveryDate: {
    type: Date,
    required: true
  },
  actualDeliveryDate: Date,
  milestones: [{
    name: String,
    description: String,
    deliverables: [String],
    dueDate: Date,
    status: { type: String, enum: ['pending','in_progress','review','completed'], default: 'pending' },
    amount: Number,
    paidAmount: { type: Number, default: 0 },
    completedAt: Date,
    attachments: [String]
  }],
  timeTracking: {
    estimatedHours: Number,
    loggedHours: { type: Number, default: 0 },
    hourlyRate: Number,
    entries: [{ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, date: Date, hours: Number, description: String, billable: { type: Boolean, default: true } }]
  },
  teamAssignment: [{ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, role: String, allocationPercentage: Number }],
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: String,
  statusHistory: [{
    status: String,
    date: Date,
    updatedBy: mongoose.Schema.Types.ObjectId,
    notes: String
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

orderSchema.index({ shopId: 1, orderNumber: 1 }, { unique: true });
orderSchema.index({ shopId: 1, customerId: 1 });
orderSchema.index({ shopId: 1, status: 1, deliveryDate: 1 });
orderSchema.index({ shopId: 1, createdAt: -1 });

orderSchema.pre('save', function(next) {
  this.balanceAmount = this.totalAmount - this.paidAmount;
  next();
});

module.exports = mongoose.model('Order', orderSchema);
