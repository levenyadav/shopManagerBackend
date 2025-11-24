const mongoose = require('mongoose');
const otpTokenSchema = new mongoose.Schema({
  channel: { type: String, enum: ['email','phone'], required: true },
  value: { type: String, required: true },
  codeHash: { type: String, required: true },
  purpose: { type: String, enum: ['reset_password','verify'], required: true },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' }
}, { timestamps: true });
otpTokenSchema.index({ channel: 1, value: 1, purpose: 1, expiresAt: 1 });
module.exports = mongoose.model('OtpToken', otpTokenSchema);

