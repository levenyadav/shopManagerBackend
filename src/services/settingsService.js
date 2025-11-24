const Shop = require('../models/Shop');

const getSettings = async (shopId) => {
  const shop = await Shop.findById(shopId).select('storeConfig settings name phone address');
  return {
    shop: { name: shop.name, phone: shop.phone, address: shop.address },
    settings: shop.settings,
    storeSettings: shop.storeConfig?.storeSettings || {}
  };
};

const updateSettings = async (shopId, payload) => {
  const shop = await Shop.findById(shopId).select('storeConfig');
  const current = shop.storeConfig?.storeSettings || {};
  const updated = { ...current };
  for (const section of ['branding','contact','notifications','invoices','payments']) {
    if (payload[section]) {
      updated[section] = { ...(current[section] || {}), ...(payload[section] || {}) };
    }
  }
  shop.storeConfig.storeSettings = updated;
  await shop.save();
  return updated;
};

module.exports = { getSettings, updateSettings };

