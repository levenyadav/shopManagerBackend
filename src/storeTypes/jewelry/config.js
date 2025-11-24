module.exports = {
  storeType: 'jewelry',
  displayName: 'Jewelry Store',
  features: {
    requireMeasurements: false,
    enableRealTimeRates: true,
    enableMakingCharges: true,
    enableSizeTracking: false,
    enableWeightTracking: true,
  },
  productTypes: ['gold', 'silver', 'platinum', 'diamond', 'gemstone'],
  orderTypes: ['custom', 'readymade', 'repair'],
  orderStatuses: ['pending', 'design', 'making', 'stone_setting', 'polish', 'ready', 'delivered'],
  metalTypes: ['gold', 'silver', 'platinum'],
  purityOptions: {
    gold: ['24K', '22K', '18K', '916', '750'],
    silver: ['999', '925', '900'],
  },
  inventoryUnits: ['grams', 'pieces', 'carats'],
  permissions: ['manage_metal_rates', 'view_making_charges'],
};
