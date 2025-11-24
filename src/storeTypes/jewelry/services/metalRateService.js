const MetalRate = require('../models/MetalRate');

async function list(shopId, query = {}) {
  const { metalType, purity } = query;
  const filter = { shopId };
  if (metalType) filter.metalType = metalType;
  if (purity) filter.purity = purity;
  return MetalRate.find(filter).sort({ date: -1 }).lean();
}

async function create(shopId, payload) {
  const doc = await MetalRate.create({ ...payload, shopId });
  return doc;
}

async function latest(shopId, metalType, purity) {
  const doc = await MetalRate.findOne({ shopId, metalType, purity, isActive: true }).sort({ date: -1 }).lean();
  return doc;
}

module.exports = { list, create, latest };

