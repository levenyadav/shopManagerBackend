module.exports = {
  storeType: 'agency',
  displayName: 'Service Agency',
  features: {
    requireMeasurements: false,
    enableRealTimeRates: false,
    enableMakingCharges: false,
    enableSizeTracking: false,
    enableWeightTracking: false,
    enableTimeTracking: true,
    enableMilestones: true,
    enableRecurring: true,
    enableTeamAssignment: true,
  },
  productTypes: ['service', 'package', 'subscription', 'addon'],
  orderTypes: ['fixed-price', 'hourly', 'retainer', 'support'],
  orderStatuses: ['lead', 'proposal', 'in_progress', 'review', 'delivered', 'maintenance', 'closed', 'cancelled'],
  inventoryUnits: ['hours', 'days', 'projects', 'campaigns', 'licenses'],
};
