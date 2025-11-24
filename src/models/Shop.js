const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  ownerName: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    sparse: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String
  },
  storeType: {
    type: String,
    enum: ['boutique', 'jewelry', 'agency'],
    default: 'boutique',
    required: true
  },
  storeConfig: {
    features: {
      requireMeasurements: { type: Boolean, default: true },
      enableRealTimeRates: { type: Boolean, default: false },
      enableMakingCharges: { type: Boolean, default: false },
      enableSizeTracking: { type: Boolean, default: true },
      enableWeightTracking: { type: Boolean, default: false },
      productTypes: { type: [String], default: ['fabric','readymade','material','accessory'] },
      orderWorkflows: { type: [String], default: ['pending','cutting','stitching','ready','delivered'] },
      measurementTypes: { type: [String], default: ['suit','shirt','blouse','kurta','pant','lehenga'] },
      inventoryUnits: { type: [String], default: ['pieces','meters','yards'] },
      enableTimeTracking: { type: Boolean, default: false },
      enableMilestones: { type: Boolean, default: false },
      enableRecurring: { type: Boolean, default: false },
      enableTeamAssignment: { type: Boolean, default: false }
    },
    storeSettings: { 
      type: mongoose.Schema.Types.Mixed, 
      default: {
        branding: {
          logoUrl: '',
          brandColor: '#111827',
          invoiceFooter: 'Thank you for your business.',
          displayWeights: true
        },
        contact: {
          email: '',
          phone: '',
          address: { street: '', city: '', state: '', pincode: '' }
        },
        notifications: {
          emailEnabled: true,
          whatsappEnabled: false,
          autoReminders: true,
          reminderSchedules: { paymentDueDays: 7, deliveryReminderHours: 24 }
        },
        invoices: {
          defaultCurrency: 'INR',
          showCertification: true
        },
        payments: {
          defaultMethod: 'cash',
          allowRefunds: true
        },
        onlineStore: {
          enabled: false,
          status: 'inactive',
          subdomain: '',
          customDomain: '',
          themeId: '',
          customizations: {
            branding: { logoUrl: '', faviconUrl: '', colorPalette: { primary: '#111827', secondary: '#6b7280' } },
            layout: 'default',
            sections: []
          },
          seo: { title: '', description: '', keywords: [] },
          policies: { shipping: '', returns: '', privacy: '' },
          social: { facebook: '', instagram: '', twitter: '', youtube: '' },
          publishedAt: null,
          lastPublishedAt: null
        },
        packaging: {
          enabled: true,
          mode: 'bulk',
          rate: 0,
          perItemMultiplyByQuantity: true
        },
        agency: {
          subType: '',
          defaultHourlyRate: 0,
          billingCycle: 'monthly',
          taxRate: 0,
          contractTemplates: []
        }
      }
    }
  },
  settings: {
    currency: {
      type: String,
      default: 'INR'
    },
    language: {
      type: String,
      default: 'en'
    },
    whatsappEnabled: {
      type: Boolean,
      default: false
    },
    autoReminders: {
      type: Boolean,
      default: true
    }
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium'],
      default: 'free'
    },
    validUntil: Date,
    limits: {
      customers: {
        type: Number,
        default: 100
      },
      orders: {
        type: Number,
        default: 500
      }
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

shopSchema.index({ phone: 1 });
shopSchema.index({ isActive: 1 });

module.exports = mongoose.model('Shop', shopSchema);
