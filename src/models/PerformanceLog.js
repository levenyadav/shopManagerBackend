const mongoose = require('mongoose');

const performanceLogSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  method: { type: String },
  url: { type: String },
  statusCode: { type: Number },
  durationMs: { type: Number },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
  ip: { type: String },
  userAgent: { type: String }
}, { timestamps: true });

performanceLogSchema.index({ timestamp: -1 });
performanceLogSchema.index({ shopId: 1, timestamp: -1 });

module.exports = mongoose.model('PerformanceLog', performanceLogSchema);
