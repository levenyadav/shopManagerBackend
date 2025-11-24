const Joi = require('joi');

const phoneNumber = Joi.string()
  .pattern(/^[6-9]\d{9}$/);

const customerValidation = {
  create: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    phone: phoneNumber.required(),
    email: Joi.string().email().allow('').optional(),
    address: Joi.object({
      street: Joi.string().allow('').optional(),
      area: Joi.string().allow('').optional(),
      city: Joi.string().allow('').optional(),
      pincode: Joi.string().pattern(/^\d{6}$/).allow('').optional(),
    }).optional(),
    preferences: Joi.object({
      metalTypes: Joi.array().items(Joi.string()).optional(),
      designs: Joi.array().items(Joi.string()).optional(),
      occasions: Joi.array().items(Joi.string()).optional(),
    }).optional(),
    tags: Joi.array().items(Joi.string()).optional(),
  }),
  update: Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    phone: phoneNumber.optional(),
    email: Joi.string().email().allow('').optional(),
    address: Joi.object({
      street: Joi.string().optional(),
      area: Joi.string().optional(),
      city: Joi.string().optional(),
      pincode: Joi.string().pattern(/^\d{6}$/).optional(),
    }).optional(),
    preferences: Joi.object({
      metalTypes: Joi.array().items(Joi.string()).optional(),
      designs: Joi.array().items(Joi.string()).optional(),
      occasions: Joi.array().items(Joi.string()).optional(),
    }).optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    isActive: Joi.boolean().optional(),
  }),
};

const productValidation = {
  create: Joi.object({
    type: Joi.string().valid('gold','silver','platinum','diamond','gemstone').required(),
    code: Joi.string().min(2).max(50).required(),
    name: Joi.string().min(2).max(200).required(),
    category: Joi.string().optional(),
    description: Joi.string().max(500).optional(),
    costPrice: Joi.number().min(0).required(),
    sellingPrice: Joi.number().min(0).required(),
    stock: Joi.object({
      quantity: Joi.number().min(0).required(),
      unit: Joi.string().valid('grams','pieces','carats').required(),
      reorderLevel: Joi.number().min(0).optional(),
    }).required(),
    jewelry: Joi.object({
      metalType: Joi.string().optional(),
      purity: Joi.string().optional(),
      grossWeight: Joi.number().min(0).optional(),
      netWeight: Joi.number().min(0).optional(),
      stoneWeight: Joi.number().min(0).optional(),
      wastagePercent: Joi.number().min(0).max(100).optional(),
      makingChargeType: Joi.string().valid('per_gram','fixed','percentage').optional(),
      makingChargeValue: Joi.number().min(0).optional(),
    }).optional(),
    pricing: Joi.object({
      useRealTimeRate: Joi.boolean().optional(),
      fixedRate: Joi.number().min(0).optional(),
      makingCharges: Joi.number().min(0).optional(),
      stoneCharges: Joi.number().min(0).optional(),
    }).optional(),
    certification: Joi.object({
      hallmarked: Joi.boolean().optional(),
      certificationNumber: Joi.string().optional(),
      certifiedBy: Joi.string().optional(),
    }).optional(),
    supplier: Joi.object({
      name: Joi.string().optional(),
      phone: phoneNumber.optional(),
      email: Joi.string().email().optional(),
    }).optional(),
    tags: Joi.array().items(Joi.string()).optional(),
  }),
  update: Joi.object({
    name: Joi.string().min(2).max(200).optional(),
    category: Joi.string().optional(),
    description: Joi.string().max(500).optional(),
    costPrice: Joi.number().min(0).optional(),
    sellingPrice: Joi.number().min(0).optional(),
    stock: Joi.object({
      quantity: Joi.number().min(0).optional(),
      reorderLevel: Joi.number().min(0).optional(),
    }).optional(),
    jewelry: Joi.object({
      metalType: Joi.string().optional(),
      purity: Joi.string().optional(),
      grossWeight: Joi.number().min(0).optional(),
      netWeight: Joi.number().min(0).optional(),
      stoneWeight: Joi.number().min(0).optional(),
      wastagePercent: Joi.number().min(0).max(100).optional(),
      makingChargeType: Joi.string().valid('per_gram','fixed','percentage').optional(),
      makingChargeValue: Joi.number().min(0).optional(),
    }).optional(),
    pricing: Joi.object({
      useRealTimeRate: Joi.boolean().optional(),
      fixedRate: Joi.number().min(0).optional(),
      makingCharges: Joi.number().min(0).optional(),
      stoneCharges: Joi.number().min(0).optional(),
    }).optional(),
    certification: Joi.object({
      hallmarked: Joi.boolean().optional(),
      certificationNumber: Joi.string().optional(),
      certifiedBy: Joi.string().optional(),
    }).optional(),
    supplier: Joi.object({
      name: Joi.string().optional(),
      phone: phoneNumber.optional(),
      email: Joi.string().email().optional(),
    }).optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    isActive: Joi.boolean().optional(),
  }),
  updateStock: Joi.object({
    quantity: Joi.number().required(),
    type: Joi.string().valid('add','remove','set').required(),
    notes: Joi.string().optional(),
  }),
};

const orderValidation = {
  create: Joi.object({
    customerId: Joi.string().hex().length(24).required(),
    items: Joi.array().items(Joi.object({
      productId: Joi.string().hex().length(24).optional(),
      type: Joi.string().valid('custom','readymade','repair').required(),
      name: Joi.string().required(),
      description: Joi.string().optional(),
      quantity: Joi.number().min(1).required(),
      jewelry: Joi.object({
        metalType: Joi.string().optional(),
        purity: Joi.string().optional(),
        grossWeight: Joi.number().min(0).optional(),
        netWeight: Joi.number().min(0).optional(),
        stoneWeight: Joi.number().min(0).optional(),
        metalRate: Joi.number().min(0).optional(),
        makingCost: Joi.number().min(0).optional(),
        stoneCost: Joi.number().min(0).optional(),
        wastageCharges: Joi.number().min(0).optional(),
        hallmarkCharges: Joi.number().min(0).optional(),
      }).optional(),
      price: Joi.number().min(0).required(),
    })).min(1).required(),
    totalAmount: Joi.number().min(0).required(),
    paidAmount: Joi.number().min(0).default(0),
    priority: Joi.string().valid('normal','urgent').default('normal'),
    deliveryDate: Joi.date().required(),
    assignedTo: Joi.string().hex().length(24).optional(),
    notes: Joi.string().optional(),
  }),
  update: Joi.object({
    items: Joi.array().items(Joi.object({
      productId: Joi.string().hex().length(24).optional(),
      type: Joi.string().valid('custom','readymade','repair').optional(),
      name: Joi.string().optional(),
      description: Joi.string().optional(),
      quantity: Joi.number().min(1).optional(),
      jewelry: Joi.object({
        metalType: Joi.string().optional(),
        purity: Joi.string().optional(),
        grossWeight: Joi.number().min(0).optional(),
        netWeight: Joi.number().min(0).optional(),
        stoneWeight: Joi.number().min(0).optional(),
        metalRate: Joi.number().min(0).optional(),
        makingCost: Joi.number().min(0).optional(),
        stoneCost: Joi.number().min(0).optional(),
        wastageCharges: Joi.number().min(0).optional(),
        hallmarkCharges: Joi.number().min(0).optional(),
      }).optional(),
      price: Joi.number().min(0).optional(),
      status: Joi.string().valid('pending','design','making','stone_setting','polish','ready','delivered').optional(),
    })).optional(),
    totalAmount: Joi.number().min(0).optional(),
    priority: Joi.string().valid('normal','urgent').optional(),
    deliveryDate: Joi.date().optional(),
    assignedTo: Joi.string().hex().length(24).optional(),
    notes: Joi.string().optional(),
  }),
  updateStatus: Joi.object({
    status: Joi.string().valid('pending','in_progress','ready','delivered','cancelled').required(),
    notes: Joi.string().optional(),
  }),
};

const metalRateValidation = {
  create: Joi.object({
    metalType: Joi.string().valid('gold','silver','platinum').required(),
    purity: Joi.string().required(),
    rate: Joi.number().min(0).required(),
    date: Joi.date().optional(),
    source: Joi.string().valid('manual','api').optional(),
    isActive: Joi.boolean().optional(),
  }),
};

module.exports = {
  customerValidation,
  productValidation,
  orderValidation,
  metalRateValidation,
};
