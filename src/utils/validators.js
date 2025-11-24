const Joi = require('joi');

// Custom validation for phone numbers
const phoneNumber = Joi.string()
  .pattern(/^[6-9]\d{9}$/)
  .messages({
    'string.pattern.base': 'Phone number must be a valid 10-digit Indian mobile number'
  });

// Auth validation schemas
const authValidation = {
  register: Joi.object({
    shopName: Joi.string().min(3).max(100).required(),
    ownerName: Joi.string().min(3).max(100).required(),
    phone: phoneNumber.required(),
    email: Joi.string().email().optional(),
    password: Joi.string().min(6).required(),
    storeType: Joi.string().valid('boutique','jewelry','agency').optional(),
    address: Joi.object({
      street: Joi.string().optional(),
      city: Joi.string().optional(),
      state: Joi.string().optional(),
      pincode: Joi.string().pattern(/^\d{6}$/).optional()
    }).optional()
  }),

  login: Joi.object({
    phone: phoneNumber.required(),
    password: Joi.string().required()
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required()
  })
};

// Customer validation schemas
const customerValidation = {
  create: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    phone: phoneNumber.required(),
    alternatePhone: phoneNumber.allow('').optional(),
    email: Joi.string().email().allow('').optional(),
    address: Joi.object({
      street: Joi.string().allow('').optional(),
      area: Joi.string().allow('').optional(),
      city: Joi.string().allow('').optional(),
      pincode: Joi.string().pattern(/^\d{6}$/).allow('').optional()
    }).optional(),
    dateOfBirth: Joi.date().allow('').optional(),
    anniversaryDate: Joi.date().allow('').optional(),
    measurements: Joi.object().optional(),
    preferences: Joi.object({
      fabricTypes: Joi.array().items(Joi.string()).optional(),
      colors: Joi.array().items(Joi.string()).optional(),
      styles: Joi.array().items(Joi.string()).optional(),
      notes: Joi.string().allow('').optional()
    }).optional(),
    tags: Joi.array().items(Joi.string()).optional()
  }),

  update: Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    phone: phoneNumber.optional(),
    alternatePhone: phoneNumber.allow('').optional(),
    email: Joi.string().email().allow('').optional(),
    address: Joi.object({
      street: Joi.string().optional(),
      area: Joi.string().optional(),
      city: Joi.string().optional(),
      pincode: Joi.string().pattern(/^\d{6}$/).optional()
    }).optional(),
    dateOfBirth: Joi.date().allow(null).optional(),
    anniversaryDate: Joi.date().allow(null).optional(),
    measurements: Joi.object().optional(),
    preferences: Joi.object({
      fabricTypes: Joi.array().items(Joi.string()).optional(),
      colors: Joi.array().items(Joi.string()).optional(),
      styles: Joi.array().items(Joi.string()).optional(),
      notes: Joi.string().optional()
    }).optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    isActive: Joi.boolean().optional()
  })
};

// Product validation schemas
const productValidation = {
  create: Joi.object({
    type: Joi.string().valid('fabric', 'readymade', 'material', 'accessory').required(),
    code: Joi.string().min(2).max(50).required(),
    name: Joi.string().min(2).max(200).required(),
    category: Joi.string().optional(),
    description: Joi.string().max(500).optional(),
    costPrice: Joi.number().min(0).required(),
    sellingPrice: Joi.number().min(0).required(),
    stock: Joi.object({
      quantity: Joi.number().min(0).required(),
      unit: Joi.string().valid('pieces', 'meters', 'kg', 'yards').required(),
      reorderLevel: Joi.number().min(0).optional(),
      sizeWiseStock: Joi.object().pattern(
        Joi.string(),
        Joi.number().min(0)
      ).optional()
    }).required(),
    attributes: Joi.object({
      color: Joi.string().optional(),
      pattern: Joi.string().optional(),
      material: Joi.string().optional(),
      brand: Joi.string().optional(),
      sizes: Joi.array().items(Joi.string()).optional(),
      weight: Joi.number().optional()
    }).optional(),
    supplier: Joi.object({
      name: Joi.string().optional(),
      phone: phoneNumber.optional(),
      email: Joi.string().email().optional()
    }).optional(),
    tags: Joi.array().items(Joi.string()).optional()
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
      sizeWiseStock: Joi.object().pattern(
        Joi.string(),
        Joi.number().min(0)
      ).optional()
    }).optional(),
    attributes: Joi.object({
      color: Joi.string().optional(),
      pattern: Joi.string().optional(),
      material: Joi.string().optional(),
      brand: Joi.string().optional(),
      sizes: Joi.array().items(Joi.string()).optional(),
      weight: Joi.number().optional()
    }).optional(),
    supplier: Joi.object({
      name: Joi.string().optional(),
      phone: phoneNumber.optional(),
      email: Joi.string().email().optional()
    }).optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    isActive: Joi.boolean().optional()
  }),

  updateStock: Joi.object({
    quantity: Joi.number().required(),
    type: Joi.string().valid('add', 'remove', 'set').required(),
    notes: Joi.string().optional()
  })
};

// Order validation schemas
const orderValidation = {
  create: Joi.object({
    customerId: Joi.string().hex().length(24).required(),
    items: Joi.array().items(Joi.object({
      productId: Joi.string().hex().length(24).optional(),
      type: Joi.string().valid('custom', 'readymade', 'alteration').required(),
      name: Joi.string().required(),
      description: Joi.string().optional(),
      quantity: Joi.number().min(1).required(),
      size: Joi.string().optional(),
      measurements: Joi.object().optional(),
      specialInstructions: Joi.string().optional(),
      price: Joi.number().min(0).required(),
      packaging: Joi.object({
        rate: Joi.number().min(0).optional()
      }).optional()
    })).min(1).required(),
    totalAmount: Joi.number().min(0).required(),
    paidAmount: Joi.number().min(0).default(0),
    priority: Joi.string().valid('normal', 'urgent').default('normal'),
    deliveryDate: Joi.date().required(),
    assignedTo: Joi.string().hex().length(24).optional(),
    notes: Joi.string().optional(),
    packaging: Joi.object({
      mode: Joi.string().valid('per_item','bulk').optional(),
      rate: Joi.number().min(0).optional()
    }).optional()
  }),

  update: Joi.object({
    items: Joi.array().items(Joi.object({
      productId: Joi.string().hex().length(24).optional(),
      type: Joi.string().valid('custom', 'readymade', 'alteration').optional(),
      name: Joi.string().optional(),
      description: Joi.string().optional(),
      quantity: Joi.number().min(1).optional(),
      size: Joi.string().optional(),
      measurements: Joi.object().optional(),
      specialInstructions: Joi.string().optional(),
      price: Joi.number().min(0).optional(),
      packaging: Joi.object({ rate: Joi.number().min(0).optional() }).optional(),
      status: Joi.string().valid('pending', 'cutting', 'stitching', 'ready', 'delivered').optional()
    })).optional(),
    totalAmount: Joi.number().min(0).optional(),
    priority: Joi.string().valid('normal', 'urgent').optional(),
    deliveryDate: Joi.date().optional(),
    assignedTo: Joi.string().hex().length(24).optional(),
    notes: Joi.string().optional(),
    packaging: Joi.object({ mode: Joi.string().valid('per_item','bulk').optional(), rate: Joi.number().min(0).optional() }).optional()
  }),

  updateStatus: Joi.object({
    status: Joi.string().valid('pending', 'in_progress', 'ready', 'delivered', 'cancelled').required(),
    notes: Joi.string().optional()
  })
};

// Payment validation schemas
const paymentValidation = {
  create: Joi.object({
    orderId: Joi.string().hex().length(24).required(),
    amount: Joi.number().min(1).required(),
    type: Joi.string().valid('advance', 'partial', 'final', 'refund').required(),
    method: Joi.string().valid('cash', 'upi', 'card', 'netbanking', 'cheque').required(),
    transactionId: Joi.string().allow('').optional(),
    notes: Joi.string().allow('').optional()
  })
};

// User validation schemas
const userValidation = {
  create: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    phone: phoneNumber.required(),
    email: Joi.string().email().optional(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('manager', 'staff').required(),
    permissions: Joi.array().items(Joi.string().valid(
      'view_orders', 'create_orders', 'edit_orders', 'delete_orders',
      'view_customers', 'create_customers', 'edit_customers', 'delete_customers',
      'view_inventory', 'manage_inventory', 'view_reports', 'manage_settings'
    )).optional()
  }),

  update: Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    email: Joi.string().email().allow('').optional(),
    role: Joi.string().valid('manager', 'staff').optional(),
    permissions: Joi.array().items(Joi.string().valid(
      'view_orders', 'create_orders', 'edit_orders', 'delete_orders',
      'view_customers', 'create_customers', 'edit_customers', 'delete_customers',
      'view_inventory', 'manage_inventory', 'view_reports', 'manage_settings'
    )).optional(),
    isActive: Joi.boolean().optional()
  })
};

// Validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }
    
    next();
  };
};

// Settings validation schema
const settingsValidation = {
  update: Joi.object({
    branding: Joi.object({
      logoUrl: Joi.string().uri().allow('').optional(),
      brandColor: Joi.string().pattern(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional(),
      invoiceFooter: Joi.string().allow('').optional(),
      displayWeights: Joi.boolean().optional()
    }).optional(),
    contact: Joi.object({
      email: Joi.string().email().allow('').optional(),
      phone: phoneNumber.allow('').optional(),
      address: Joi.object({
        street: Joi.string().allow('').optional(),
        city: Joi.string().allow('').optional(),
        state: Joi.string().allow('').optional(),
        pincode: Joi.string().pattern(/^\d{6}$/).allow('').optional()
      }).optional()
    }).optional(),
    notifications: Joi.object({
      emailEnabled: Joi.boolean().optional(),
      whatsappEnabled: Joi.boolean().optional(),
      autoReminders: Joi.boolean().optional(),
      reminderSchedules: Joi.object({
        paymentDueDays: Joi.number().min(0).max(60).optional(),
        deliveryReminderHours: Joi.number().min(0).max(72).optional()
      }).optional()
    }).optional(),
    invoices: Joi.object({
      defaultCurrency: Joi.string().optional(),
      showCertification: Joi.boolean().optional()
    }).optional(),
    payments: Joi.object({
      defaultMethod: Joi.string().valid('cash','upi','card','netbanking','cheque').optional(),
      allowRefunds: Joi.boolean().optional()
    }).optional()
  })
};

// Store Builder validation schemas
const storeBuilderValidation = {
  initialize: Joi.object({
    themeId: Joi.string().allow('').optional()
  }),
  updateConfig: Joi.object({
    enabled: Joi.boolean().optional(),
    status: Joi.string().valid('inactive','draft','published','suspended').optional(),
    themeId: Joi.string().allow('').optional(),
    customizations: Joi.object({
      branding: Joi.object({
        logoUrl: Joi.string().uri().allow('').optional(),
        faviconUrl: Joi.string().uri().allow('').optional(),
        colorPalette: Joi.object({
          primary: Joi.string().pattern(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional(),
          secondary: Joi.string().pattern(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional()
        }).optional()
      }).optional(),
      layout: Joi.string().valid('default','grid','catalog').optional(),
      sections: Joi.array().items(Joi.object()).optional()
    }).optional(),
    seo: Joi.object({
      title: Joi.string().allow('').optional(),
      description: Joi.string().allow('').optional(),
      keywords: Joi.array().items(Joi.string()).optional()
    }).optional(),
    policies: Joi.object({
      shipping: Joi.string().allow('').optional(),
      returns: Joi.string().allow('').optional(),
      privacy: Joi.string().allow('').optional()
    }).optional(),
    social: Joi.object({
      facebook: Joi.string().uri().allow('').optional(),
      instagram: Joi.string().uri().allow('').optional(),
      twitter: Joi.string().uri().allow('').optional(),
      youtube: Joi.string().uri().allow('').optional()
    }).optional()
  }),
  setVisibility: Joi.object({
    enabled: Joi.boolean().required()
  }),
  updateOnlineConfig: Joi.object({
    onlinePrice: Joi.number().min(0).optional(),
    onlineStock: Joi.number().min(0).optional(),
    displayOrder: Joi.number().min(0).optional(),
    featured: Joi.boolean().optional(),
    heroMedia: Joi.array().items(Joi.string().uri()).optional()
  }),
  checkSubdomain: Joi.object({
    subdomain: Joi.string().pattern(/^[a-z0-9-]{3,63}$/).required()
  }),
  setSubdomain: Joi.object({
    subdomain: Joi.string().pattern(/^[a-z0-9-]{3,63}$/).required()
  })
};

module.exports = {
  authValidation,
  customerValidation,
  productValidation,
  orderValidation,
  paymentValidation,
  userValidation,
  validate,
  settingsValidation
  ,storeBuilderValidation
};
