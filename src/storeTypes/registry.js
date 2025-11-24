const boutique = {
  controllers: {
    customer: require('../controllers/customerController'),
    product: require('../controllers/productController'),
    order: require('../controllers/orderController'),
    payment: require('../controllers/paymentController'),
  },
  validators: require('../utils/validators'),
  config: require('./boutique/config'),
};

const jewelry = {
  controllers: {
    customer: require('./jewelry/controllers/customerController'),
    product: require('./jewelry/controllers/productController'),
    order: require('./jewelry/controllers/orderController'),
    payment: require('../controllers/paymentController'),
    metalRate: require('./jewelry/controllers/metalRateController'),
  },
  validators: require('./jewelry/validators/schemas'),
  config: require('./jewelry/config'),
};

const registry = {
  boutique,
  jewelry,
  agency: {
    controllers: {
      customer: require('../controllers/customerController'),
      product: require('../controllers/productController'),
      order: require('../controllers/orderController'),
      payment: require('../controllers/paymentController'),
    },
    validators: require('../utils/validators'),
    config: require('./agency/config'),
  },
};

function getStore(storeType = 'boutique') {
  return registry[storeType] || registry.boutique;
}

function getController(storeType, domain) {
  const store = getStore(storeType);
  return store.controllers[domain];
}

function getValidators(storeType) {
  const store = getStore(storeType);
  return store.validators;
}

function getConfig(storeType) {
  const store = getStore(storeType);
  return store.config;
}

module.exports = {
  getController,
  getValidators,
  getConfig,
};
