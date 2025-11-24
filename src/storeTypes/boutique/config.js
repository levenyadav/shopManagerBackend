module.exports = {
  storeType: 'boutique',
  displayName: 'Boutique/Tailor',
  features: {
    requireMeasurements: true,
    enableRealTimeRates: false,
    enableMakingCharges: false,
    enableSizeTracking: true,
    enableWeightTracking: false,
  },
  productTypes: ['fabric', 'readymade', 'material', 'accessory'],
  orderTypes: ['custom', 'readymade', 'alteration'],
  orderStatuses: ['pending', 'cutting', 'stitching', 'ready', 'delivered'],
  measurementTypes: ['suit', 'shirt', 'blouse', 'kurta', 'pant', 'lehenga'],
  inventoryUnits: ['meters', 'yards', 'pieces'],
  permissions: ['manage_measurements', 'view_fabric_inventory'],
};
