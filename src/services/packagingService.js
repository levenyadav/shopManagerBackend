const computePackaging = (orderData, storeSettings, storeType) => {
  const cfg = (storeSettings?.packaging) || { enabled: true, mode: 'bulk', rate: 0, perItemMultiplyByQuantity: true };
  if (cfg.enabled === false) return { mode: cfg.mode, rate: 0, amount: 0, perItem: [] };
  const mode = orderData.packaging?.mode || cfg.mode;
  const defaultRate = orderData.packaging?.rate ?? cfg.rate ?? 0;
  let amount = 0;
  const perItem = [];
  const items = orderData.items || [];
  if (mode === 'per_item') {
    for (const item of items) {
      const rate = (item.packaging?.rate ?? defaultRate) || 0;
      const qty = cfg.perItemMultiplyByQuantity ? (item.quantity || 1) : 1;
      const itemAmount = rate * qty;
      perItem.push({ rate, amount: itemAmount });
      amount += itemAmount;
    }
  } else {
    amount = defaultRate;
  }
  return { mode, rate: defaultRate, amount, perItem };
};

module.exports = { computePackaging };
