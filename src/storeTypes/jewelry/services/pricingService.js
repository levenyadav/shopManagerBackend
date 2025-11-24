const MetalRate = require('../models/MetalRate');

async function getLatestRate(shopId, metalType, purity) {
  const rateDoc = await MetalRate.findOne({ shopId, metalType, purity, isActive: true })
    .sort({ date: -1 })
    .lean();
  return rateDoc?.rate || null;
}

function computeItemPrice(item, fallbackRate) {
  const rate = item.jewelry?.metalRate ?? fallbackRate ?? 0;
  const netWeight = item.jewelry?.netWeight ?? 0;
  const baseMetal = rate * netWeight;
  const making = item.jewelry?.makingCost ?? 0;
  const stone = item.jewelry?.stoneCost ?? 0;
  const wastage = item.jewelry?.wastageCharges ?? 0;
  const hallmark = item.jewelry?.hallmarkCharges ?? 0;
  return baseMetal + making + stone + wastage + hallmark;
}

module.exports = {
  getLatestRate,
  computeItemPrice,
};

