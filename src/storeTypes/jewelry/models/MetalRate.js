const mongoose = require('mongoose');

const metalRateSchema = new mongoose.Schema({
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  metalType: { type: String, enum: ['gold', 'silver', 'platinum'], required: true },
  purity: { type: String, required: true },
  rate: { type: Number, required: true }, // per gram
  date: { type: Date, default: Date.now },
  source: { type: String, enum: ['manual', 'api'], default: 'manual' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

metalRateSchema.index({ shopId: 1, metalType: 1, purity: 1, date: -1 });

module.exports = mongoose.model('MetalRate', metalRateSchema);

