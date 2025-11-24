const swaggerJsdoc = require('swagger-jsdoc');
const { API_VERSION } = require('./environment');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Boutique Manager API',
      version: '1.0.0',
      description: 'Multi-store API for boutique and jewelry stores',
    },
    servers: [{ url: API_VERSION }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        PublicProduct: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            code: { type: 'string' },
            name: { type: 'string' },
            price: { type: 'number' },
            images: { type: 'array', items: { type: 'string' } },
            featured: { type: 'boolean' },
            heroMedia: { type: 'array', items: { type: 'string' } },
            attributes: { type: 'object' }
          }
        },
        PaginatedProducts: {
          type: 'object',
          properties: {
            data: { type: 'array', items: { $ref: '#/components/schemas/PublicProduct' } },
            meta: { type: 'object', properties: { page: { type: 'number' }, limit: { type: 'number' }, total: { type: 'number' }, pages: { type: 'number' } } }
          }
        },
        Stock: {
          type: 'object',
          properties: {
            quantity: { type: 'number' },
            unit: { type: 'string', enum: ['grams','pieces','carats','meters','yards','kg'] },
            reorderLevel: { type: 'number' },
          },
          required: ['quantity','unit'],
        },
        Jewelry: {
          type: 'object',
          properties: {
            metalType: { type: 'string', enum: ['gold','silver','platinum'] },
            purity: { type: 'string' },
            grossWeight: { type: 'number' },
            netWeight: { type: 'number' },
            stoneWeight: { type: 'number' },
            wastagePercent: { type: 'number', minimum: 0, maximum: 100 },
            makingChargeType: { type: 'string', enum: ['per_gram','fixed','percentage'] },
            makingChargeValue: { type: 'number' },
          },
        },
        Pricing: {
          type: 'object',
          properties: {
            useRealTimeRate: { type: 'boolean' },
            fixedRate: { type: 'number' },
            makingCharges: { type: 'number' },
            stoneCharges: { type: 'number' },
          }
        },
        Certification: {
          type: 'object',
          properties: {
            hallmarked: { type: 'boolean' },
            certificationNumber: { type: 'string' },
            certifiedBy: { type: 'string' },
          }
        },
        Supplier: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            phone: { type: 'string' },
            email: { type: 'string' },
            lastPurchaseDate: { type: 'string', format: 'date-time' },
          }
        },
        AuthRegister: {
          type: 'object',
          properties: {
            shopName: { type: 'string' },
            ownerName: { type: 'string' },
            phone: { type: 'string' },
            email: { type: 'string' },
            password: { type: 'string' },
            storeType: { type: 'string', enum: ['boutique','jewelry'] },
            address: { type: 'object' },
          },
          required: ['shopName','ownerName','phone','password'],
        },
        AuthLogin: {
          type: 'object',
          properties: { phone: { type: 'string' }, password: { type: 'string' } },
          required: ['phone','password'],
        },
        CustomerCreate: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            phone: { type: 'string' },
            email: { type: 'string' },
            address: { type: 'object' },
            measurements: { type: 'object' },
            preferences: { type: 'object' },
            tags: { type: 'array', items: { type: 'string' } },
          },
          required: ['name','phone'],
        },
        ProductCreate: {
          type: 'object',
          properties: {
            type: { type: 'string' },
            code: { type: 'string' },
            name: { type: 'string' },
            category: { type: 'string' },
            costPrice: { type: 'number' },
            sellingPrice: { type: 'number' },
            stock: { $ref: '#/components/schemas/Stock' },
            jewelry: { $ref: '#/components/schemas/Jewelry' },
            pricing: { $ref: '#/components/schemas/Pricing' },
            certification: { $ref: '#/components/schemas/Certification' },
            supplier: { $ref: '#/components/schemas/Supplier' },
            tags: { type: 'array', items: { type: 'string' } },
          },
          required: ['type','code','name','costPrice','sellingPrice','stock'],
        },
        OrderCreate: {
          type: 'object',
          properties: {
            customerId: { type: 'string' },
            items: { type: 'array', items: { type: 'object' } },
            totalAmount: { type: 'number' },
            paidAmount: { type: 'number' },
            priority: { type: 'string' },
            deliveryDate: { type: 'string', format: 'date-time' },
            assignedTo: { type: 'string' },
            notes: { type: 'string' },
            packaging: { type: 'object', properties: { mode: { type: 'string', enum: ['per_item','bulk'] }, rate: { type: 'number' } } }
          },
          required: ['customerId','items','totalAmount','deliveryDate'],
        },
        PaymentCreate: {
          type: 'object',
          properties: {
            orderId: { type: 'string' },
            amount: { type: 'number' },
            type: { type: 'string' },
            method: { type: 'string' },
            transactionId: { type: 'string' },
            notes: { type: 'string' },
          },
          required: ['orderId','amount','type','method'],
        },
        JewelryRateCreate: {
          type: 'object',
          properties: {
            metalType: { type: 'string' },
            purity: { type: 'string' },
            rate: { type: 'number' },
            source: { type: 'string' },
          },
          required: ['metalType','purity','rate'],
        },
        SettingsUpdate: {
          type: 'object',
          properties: {
            branding: {
              type: 'object',
              properties: {
                logoUrl: { type: 'string' },
                brandColor: { type: 'string' },
                invoiceFooter: { type: 'string' },
                displayWeights: { type: 'boolean' }
              }
            },
            contact: {
              type: 'object',
              properties: {
                email: { type: 'string' },
                phone: { type: 'string' },
                address: { type: 'object', properties: { street: { type: 'string' }, city: { type: 'string' }, state: { type: 'string' }, pincode: { type: 'string' } } }
              }
            },
            notifications: {
              type: 'object',
              properties: {
                emailEnabled: { type: 'boolean' },
                whatsappEnabled: { type: 'boolean' },
                autoReminders: { type: 'boolean' },
                reminderSchedules: { type: 'object', properties: { paymentDueDays: { type: 'number' }, deliveryReminderHours: { type: 'number' } } }
              }
            },
            invoices: {
              type: 'object',
              properties: {
                defaultCurrency: { type: 'string' },
                showCertification: { type: 'boolean' }
              }
            },
            payments: {
              type: 'object',
              properties: {
                defaultMethod: { type: 'string' },
                allowRefunds: { type: 'boolean' }
              }
            },
            packaging: {
              type: 'object',
              properties: {
                enabled: { type: 'boolean' },
                mode: { type: 'string', enum: ['per_item','bulk'] },
                rate: { type: 'number' },
                perItemMultiplyByQuantity: { type: 'boolean' }
              }
            }
          }
        },
        SettingsResponse: {
          type: 'object',
          properties: {
            shop: { type: 'object', properties: { name: { type: 'string' }, phone: { type: 'string' }, address: { type: 'object' } } },
            settings: { type: 'object' },
            storeSettings: { type: 'object' }
          }
        },
        OtpSend: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            phone: { type: 'string' },
            purpose: { type: 'string', enum: ['reset_password','verify'] }
          }
        },
        OtpVerify: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            phone: { type: 'string' },
            otp: { type: 'string' },
            purpose: { type: 'string', enum: ['reset_password','verify'] }
          }
        },
        ResetPassword: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            phone: { type: 'string' },
            newPassword: { type: 'string' },
            otp: { type: 'string' }
          },
          required: ['newPassword','otp']
        },
        StoreOnlineConfig: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            status: { type: 'string', enum: ['inactive','draft','published','suspended'] },
            subdomain: { type: 'string' },
            customDomain: { type: 'string' },
            themeId: { type: 'string' },
            customizations: {
              type: 'object',
              properties: {
                branding: { type: 'object', properties: { logoUrl: { type: 'string' }, faviconUrl: { type: 'string' }, colorPalette: { type: 'object', properties: { primary: { type: 'string' }, secondary: { type: 'string' } } } } },
                layout: { type: 'string' },
                sections: { type: 'array', items: { $ref: '#/components/schemas/StoreSection' } }
              }
            },
            seo: { type: 'object' },
            policies: { type: 'object' },
            social: { type: 'object' }
          }
        },
        StoreSection: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['hero','banner','featured','categories','testimonials'] },
            content: { type: 'object' },
            order: { type: 'number' }
          }
        },
        ProductOnlineConfig: {
          type: 'object',
          properties: {
            onlineVisibility: { type: 'boolean' },
            featured: { type: 'boolean' },
            onlinePrice: { type: 'number' },
            onlineStock: { type: 'number' },
            displayOrder: { type: 'number' },
            heroMedia: { type: 'array', items: { type: 'string' } }
          }
        },
        PublicStoreInfo: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            storeType: { type: 'string' },
            branding: { type: 'object' },
            layout: { type: 'string' },
            sections: { type: 'array', items: { $ref: '#/components/schemas/StoreSection' } },
            seo: { type: 'object' },
            policies: { type: 'object' },
            social: { type: 'object' }
          }
        },
        PublicOrderCreate: {
          type: 'object',
          properties: {
            customerId: { type: 'string' },
            items: { type: 'array', items: { type: 'object', properties: { productId: { type: 'string' }, type: { type: 'string' }, name: { type: 'string' }, quantity: { type: 'number' }, price: { type: 'number' } } } },
            deliveryDate: { type: 'string', format: 'date-time' },
            notes: { type: 'string' }
          }
        }
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth' },
      { name: 'Customers' },
      { name: 'Products' },
      { name: 'Orders' },
      { name: 'Payments' },
      { name: 'Reports' },
      { name: 'MetalRates' },
      { name: 'StoreBuilder' },
      { name: 'Storefront' },
      { name: 'Exports' },
      { name: 'Imports' },
      { name: 'Backup' },
    ],
    paths: {
      '/auth/register': {
        post: { tags: ['Auth'], summary: 'Register shop', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthRegister' } } } }, responses: { 201: { description: 'Registered' } } }
      },
      '/auth/login': {
        post: { tags: ['Auth'], summary: 'Login', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthLogin' } } } }, responses: { 200: { description: 'Logged in' } } }
      },
      '/auth/refresh': { post: { tags: ['Auth'], summary: 'Refresh token', responses: { 200: { description: 'Refreshed' } } } },
      '/auth/me': { get: { tags: ['Auth'], summary: 'Current user', responses: { 200: { description: 'Me' } } } },
      '/auth/change-password': { post: { tags: ['Auth'], summary: 'Change password', responses: { 200: { description: 'Changed' } } } },
      '/auth/logout': { post: { tags: ['Auth'], summary: 'Logout', responses: { 200: { description: 'Logged out' } } } },

      '/customers': {
        get: { tags: ['Customers'], summary: 'List customers', responses: { 200: { description: 'OK' } } },
        post: {
          tags: ['Customers'], summary: 'Create customer',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CustomerCreate' },
                examples: {
                  boutiqueCustomer: {
                    summary: 'Boutique customer with measurements',
                    value: {
                      name: 'Asha', phone: '9123456789', email: 'asha@example.com',
                      address: { street: 'MG Road', city: 'Mumbai' },
                      measurements: { blouse: { bust: 34, waist: 28 } },
                      preferences: { fabricTypes: ['silk'], colors: ['red'] },
                      tags: ['vip']
                    }
                  },
                  jewelryCustomer: {
                    summary: 'Jewelry customer',
                    value: { name: 'Ravi', phone: '9876543210', email: 'ravi@example.com', address: { city: 'Pune' }, tags: ['gold'] }
                  }
                }
              }
            }
          },
          responses: { 201: { description: 'Created' } }
        },
      },
      '/customers/search': { get: { tags: ['Customers'], summary: 'Search customers', responses: { 200: { description: 'OK' } } } },
      '/customers/{id}': {
        get: { tags: ['Customers'], summary: 'Get customer', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } } },
        put: { tags: ['Customers'], summary: 'Update customer', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
        delete: { tags: ['Customers'], summary: 'Delete customer', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
      },
      '/customers/{id}/measurements/{type}': {
        put: { tags: ['Customers'], summary: 'Update measurements', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, { name: 'type', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } }
      },
      '/customers/{id}/stats': { get: { tags: ['Customers'], summary: 'Customer stats', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },

      '/products': {
        get: { tags: ['Products'], summary: 'List products', responses: { 200: { description: 'OK' } } },
        post: {
          tags: ['Products'],
          summary: 'Create product',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ProductCreate' },
                examples: {
                  silverBracelet: {
                    summary: 'Silver bracelet (grams, jewelry fields)',
                    value: {
                      type: 'silver',
                      code: 'Braclet001',
                      name: '925 Silver Braclet',
                      category: 'Bangle',
                      costPrice: 1000,
                      sellingPrice: 1500,
                      stock: { quantity: 10, unit: 'grams', reorderLevel: 50 },
                      jewelry: {
                        metalType: 'silver', purity: '925', grossWeight: 12.3, netWeight: 11.8,
                        stoneWeight: 0.5, wastagePercent: 5, makingChargeType: 'per_gram', makingChargeValue: 150
                      },
                      pricing: { useRealTimeRate: true, stoneCharges: 800 },
                      certification: { hallmarked: true, certificationNumber: 'HMK-123456' },
                      supplier: { name: 'ABC Jewels' },
                      tags: ['bangle','925','silver']
                    }
                  },
                  goldBangle: {
                    summary: 'Gold bangle (22K)',
                    value: {
                      type: 'gold', code: 'GLD-0001', name: '22K Gold Bangle', category: 'Bangle',
                      costPrice: 4500, sellingPrice: 5200,
                      stock: { quantity: 250, unit: 'grams', reorderLevel: 50 },
                      jewelry: {
                        metalType: 'gold', purity: '22K', grossWeight: 12.3, netWeight: 11.8,
                        stoneWeight: 0.5, wastagePercent: 5, makingChargeType: 'per_gram', makingChargeValue: 150
                      },
                      pricing: { useRealTimeRate: true, stoneCharges: 800 },
                      certification: { hallmarked: true, certificationNumber: 'HMK-123456' },
                      supplier: { name: 'ABC Jewels' },
                      tags: ['bangle','22k','gold']
                    }
                  }
                }
              }
            }
          },
          responses: { 201: { description: 'Created' } }
        },
      },
      '/products/low-stock': { get: { tags: ['Products'], summary: 'Low stock products', responses: { 200: { description: 'OK' } } } },
      '/products/stats': { get: { tags: ['Products'], summary: 'Product stats', responses: { 200: { description: 'OK' } } } },
      '/products/{id}': {
        get: { tags: ['Products'], summary: 'Get product', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } },
        put: { tags: ['Products'], summary: 'Update product', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
        delete: { tags: ['Products'], summary: 'Delete product', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
      },
      '/products/{id}/stock': {
        put: { tags: ['Products'], summary: 'Update stock', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } },
      },
      '/products/{id}/stock/{size}': {
        put: { tags: ['Products'], summary: 'Update size-wise stock', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, { name: 'size', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } },
      },
      '/products/{id}/images/upload': {
        post: {
          tags: ['Products'],
          summary: 'Upload product images',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: { images: { type: 'array', items: { type: 'string', format: 'binary' } } }
                }
              }
            }
          },
          responses: { 201: { description: 'Uploaded', content: { 'application/json': { schema: { type: 'object', properties: { urls: { type: 'array', items: { type: 'string' } } } } } } } }
        }
      },
      '/products/{id}/hero-media/upload': {
        post: {
          tags: ['Products'],
          summary: 'Upload product hero media',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: { media: { type: 'array', items: { type: 'string', format: 'binary' } } }
                }
              }
            }
          },
          responses: { 201: { description: 'Uploaded', content: { 'application/json': { schema: { type: 'object', properties: { urls: { type: 'array', items: { type: 'string' } } } } } } } }
        }
      },
      '/products/{id}/images': {
        delete: {
          tags: ['Products'],
          summary: 'Delete product images',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { urls: { type: 'array', items: { type: 'string' } } } } } } },
          responses: { 200: { description: 'Deleted' } }
        }
      },
      '/products/{id}/hero-media': {
        delete: {
          tags: ['Products'],
          summary: 'Delete product hero media',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { urls: { type: 'array', items: { type: 'string' } } } } } } },
          responses: { 200: { description: 'Deleted' } }
        }
      },

      '/orders': {
        get: { tags: ['Orders'], summary: 'List orders', responses: { 200: { description: 'OK' } } },
        post: {
          tags: ['Orders'], summary: 'Create order',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrderCreate' },
                examples: {
                  boutiqueOrder: {
                    summary: 'Boutique tailoring order',
                    value: {
                      customerId: '64f0c2e3a1b2c3d4e5f67890',
                      items: [
                        { type: 'custom', name: 'Blouse stitching', quantity: 1, measurements: { bust: 34, waist: 28 }, price: 800 }
                      ],
                      packaging: { mode: 'bulk', rate: 50 },
                      totalAmount: 850,
                      paidAmount: 200,
                      priority: 'normal',
                      deliveryDate: '2025-12-31T10:00:00.000Z'
                    }
                  },
                  jewelryOrder: {
                    summary: 'Jewelry custom order (weight based)',
                    value: {
                      customerId: '64f0c2e3a1b2c3d4e5f67890',
                      items: [
                        {
                          type: 'custom', name: 'Gold ring', quantity: 1,
                          jewelry: { metalType: 'gold', purity: '22K', netWeight: 5.2, makingCost: 1200, stoneCost: 300 },
                          packaging: { rate: 10 },
                          price: 0
                        }
                      ],
                      packaging: { mode: 'per_item', rate: 10 },
                      totalAmount: 10,
                      paidAmount: 0,
                      priority: 'urgent',
                      deliveryDate: '2025-12-31T10:00:00.000Z'
                    }
                  }
                }
              }
            }
          },
          responses: { 201: { description: 'Created' } }
        },
      },
      '/orders/today': { get: { tags: ['Orders'], summary: "Today's orders", responses: { 200: { description: 'OK' } } } },
      '/orders/pending': { get: { tags: ['Orders'], summary: 'Pending orders', responses: { 200: { description: 'OK' } } } },
      '/orders/{id}': {
        get: { tags: ['Orders'], summary: 'Get order', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } },
        put: { tags: ['Orders'], summary: 'Update order', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
        delete: { tags: ['Orders'], summary: 'Delete order', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
      },
      '/orders/{id}/status': { put: { tags: ['Orders'], summary: 'Update order status', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } } },

      '/payments': {
        get: { tags: ['Payments'], summary: 'List payments', responses: { 200: { description: 'OK' } } },
        post: {
          tags: ['Payments'], summary: 'Create payment',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/PaymentCreate' },
                examples: {
                  advancePayment: {
                    summary: 'Advance payment',
                    value: { orderId: '64f0c2e3a1b2c3d4e5f67890', amount: 500, type: 'advance', method: 'upi', transactionId: 'TXN123' }
                  }
                }
              }
            }
          },
          responses: { 201: { description: 'Created' } }
        },
      },
      '/payments/pending': { get: { tags: ['Payments'], summary: 'Pending payments', responses: { 200: { description: 'OK' } } } },
      '/payments/summary': { get: { tags: ['Payments'], summary: 'Payments summary', responses: { 200: { description: 'OK' } } } },
      '/payments/daily': { get: { tags: ['Payments'], summary: 'Daily collection', responses: { 200: { description: 'OK' } } } },
      '/payments/{id}': { get: { tags: ['Payments'], summary: 'Get payment', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },
      '/payments/{id}/invoice': { get: { tags: ['Payments'], summary: 'Payment invoice', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },
      '/payments/{id}/invoice.pdf': {
        get: {
          tags: ['Payments'],
          summary: 'Generate payment invoice PDF',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'download', in: 'query', required: false, schema: { type: 'boolean' } },
            { name: 'theme', in: 'query', required: false, schema: { type: 'string', enum: ['light','dark'] } }
          ],
          responses: {
            200: {
              description: 'PDF invoice',
              content: {
                'application/pdf': {
                  schema: { type: 'string', format: 'binary' }
                }
              }
            }
          }
        }
      },
      '/exports/customers.csv': { get: { tags: ['Exports'], summary: 'Export customers CSV', responses: { 200: { description: 'CSV', content: { 'text/csv': { schema: { type: 'string', format: 'binary' } } } } } } },
      '/exports/orders.csv': { get: { tags: ['Exports'], summary: 'Export orders CSV', responses: { 200: { description: 'CSV', content: { 'text/csv': { schema: { type: 'string', format: 'binary' } } } } } } },
      '/exports/payments.csv': { get: { tags: ['Exports'], summary: 'Export payments CSV', responses: { 200: { description: 'CSV', content: { 'text/csv': { schema: { type: 'string', format: 'binary' } } } } } } },
      '/imports/customers': {
        post: {
          tags: ['Imports'],
          summary: 'Import customers (CSV or JSON array)',
          parameters: [
            { name: 'dryRun', in: 'query', schema: { type: 'string', enum: ['true','false'] } },
            { name: 'upsert', in: 'query', schema: { type: 'string', enum: ['true','false'] } }
          ],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } },
              'application/json': { schema: { type: 'array', items: { type: 'object' } } }
            }
          },
          responses: { 200: { description: 'Processed' } }
        }
      },
      '/imports/products': {
        post: {
          tags: ['Imports'],
          summary: 'Import products (CSV or JSON array)',
          parameters: [
            { name: 'dryRun', in: 'query', schema: { type: 'string', enum: ['true','false'] } },
            { name: 'upsert', in: 'query', schema: { type: 'string', enum: ['true','false'] } }
          ],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } },
              'application/json': { schema: { type: 'array', items: { type: 'object' } } }
            }
          },
          responses: { 200: { description: 'Processed' } }
        }
      },
      '/imports/orders': {
        post: {
          tags: ['Imports'],
          summary: 'Import orders (JSON array)',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'array', items: { type: 'object' } } } } },
          responses: { 200: { description: 'Processed' } }
        }
      },
      '/imports/payments': {
        post: {
          tags: ['Imports'],
          summary: 'Import payments (JSON array)',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'array', items: { type: 'object' } } } } },
          responses: { 200: { description: 'Processed' } }
        }
      },
      '/backup': {
        get: {
          tags: ['Backup'],
          summary: 'Backup shop data as JSON',
          responses: { 200: { description: 'Backup JSON', content: { 'application/json': { schema: { type: 'object' } } } } }
        }
      },
      '/restore': {
        post: {
          tags: ['Backup'],
          summary: 'Restore shop data from JSON',
          parameters: [{ name: 'dryRun', in: 'query', schema: { type: 'string', enum: ['true','false'] } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { products: { type: 'array', items: { type: 'object' } }, customers: { type: 'array', items: { type: 'object' } }, orders: { type: 'array', items: { type: 'object' } }, payments: { type: 'array', items: { type: 'object' } }, metalRates: { type: 'array', items: { type: 'object' } } } } } } },
          responses: { 200: { description: 'Restore processed' } }
        }
      },
      '/settings': {
        get: {
          tags: ['Settings'],
          summary: 'Get store settings',
          responses: { 200: { description: 'OK', content: { 'application/json': { schema: { $ref: '#/components/schemas/SettingsResponse' } } } } }
        },
        put: {
          tags: ['Settings'],
          summary: 'Update store settings',
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/SettingsUpdate' } } } },
          responses: { 200: { description: 'Updated' } }
        }
      },
      '/auth/send-otp': {
        post: { tags: ['Auth'], summary: 'Send OTP', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/OtpSend' } } } }, responses: { 200: { description: 'OTP sent' } } }
      },
      '/auth/verify-otp': {
        post: { tags: ['Auth'], summary: 'Verify OTP', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/OtpVerify' } } } }, responses: { 200: { description: 'OTP verified' } } }
      },
      '/auth/reset-password': {
        post: { tags: ['Auth'], summary: 'Reset password with OTP', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ResetPassword' } } } }, responses: { 200: { description: 'Password changed' } } }
      },

      '/reports/dashboard': { get: { tags: ['Reports'], summary: 'Dashboard stats', responses: { 200: { description: 'OK' } } } },

      '/metal-rates': {
        get: { tags: ['MetalRates'], summary: 'List metal rates', responses: { 200: { description: 'OK' } } },
        post: {
          tags: ['MetalRates'], summary: 'Create metal rate',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/JewelryRateCreate' },
                examples: {
                  gold22K: { summary: 'Gold 22K rate', value: { metalType: 'gold', purity: '22K', rate: 6200, source: 'manual' } },
                  silver925: { summary: 'Silver 925 rate', value: { metalType: 'silver', purity: '925', rate: 75, source: 'manual' } }
                }
              }
            }
          },
          responses: { 201: { description: 'Created' } }
        },
      },
      '/metal-rates/latest': { get: { tags: ['MetalRates'], summary: 'Latest metal rate', parameters: [{ name: 'metalType', in: 'query', schema: { type: 'string' } }, { name: 'purity', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },
      '/store-builder/status': { get: { tags: ['StoreBuilder'], summary: 'Store builder status', responses: { 200: { description: 'OK', content: { 'application/json': { schema: { $ref: '#/components/schemas/StoreOnlineConfig' } } } } } } },
      '/store-builder/initialize': { post: { tags: ['StoreBuilder'], summary: 'Initialize online store', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { themeId: { type: 'string' } } } } } }, responses: { 200: { description: 'Initialized' } } } },
      '/store-builder/config': { put: { tags: ['StoreBuilder'], summary: 'Update store config', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/StoreOnlineConfig' } } } }, responses: { 200: { description: 'Updated' } } } },
      '/store-builder/publish': { post: { tags: ['StoreBuilder'], summary: 'Publish store', responses: { 200: { description: 'Published' } } } },
      '/store-builder/unpublish': { post: { tags: ['StoreBuilder'], summary: 'Unpublish store', responses: { 200: { description: 'Unpublished' } } } },
      '/store-builder/products': { get: { tags: ['StoreBuilder'], summary: 'List products with online flags', responses: { 200: { description: 'OK' } } } },
      '/store-builder/products/{id}/visibility': { put: { tags: ['StoreBuilder'], summary: 'Set product online visibility', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { enabled: { type: 'boolean' } } } } } }, responses: { 200: { description: 'Updated' } } } },
      '/store-builder/products/{id}/online-config': { put: { tags: ['StoreBuilder'], summary: 'Update product online config', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ProductOnlineConfig' } } } }, responses: { 200: { description: 'Updated' } } } },
      '/store-builder/branding/logo/upload': {
        post: {
          tags: ['StoreBuilder'],
          summary: 'Upload store logo',
          requestBody: {
            required: true,
            content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } } }
          },
          responses: { 201: { description: 'Uploaded' } }
        }
      },
      '/store-builder/branding/favicon/upload': {
        post: {
          tags: ['StoreBuilder'],
          summary: 'Upload store favicon',
          requestBody: {
            required: true,
            content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } } }
          },
          responses: { 201: { description: 'Uploaded' } }
        }
      },
      '/store-builder/branding/logo': { delete: { tags: ['StoreBuilder'], summary: 'Delete store logo', responses: { 200: { description: 'Deleted' } } } },
      '/store-builder/branding/favicon': { delete: { tags: ['StoreBuilder'], summary: 'Delete store favicon', responses: { 200: { description: 'Deleted' } } } },
      '/store-builder/domain/check-subdomain': { post: { tags: ['StoreBuilder'], summary: 'Check subdomain availability', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { subdomain: { type: 'string' } } } } } }, responses: { 200: { description: 'OK' } } } },
      '/store-builder/domain/subdomain': { put: { tags: ['StoreBuilder'], summary: 'Set subdomain', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { subdomain: { type: 'string' } } } } } }, responses: { 200: { description: 'Updated' } } } },
      '/storefront': { get: { tags: ['Storefront'], summary: 'Public store info', responses: { 200: { description: 'OK', content: { 'application/json': { schema: { $ref: '#/components/schemas/PublicStoreInfo' } } } } } } },
      '/storefront/products': { get: { tags: ['Storefront'], summary: 'Public products', parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'category', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'minPrice', in: 'query', schema: { type: 'number' } },
        { name: 'maxPrice', in: 'query', schema: { type: 'number' } }
      ], responses: { 200: { description: 'OK', content: { 'application/json': { schema: { $ref: '#/components/schemas/PaginatedProducts' } } } } } } },
      '/storefront/products/{id}': { get: { tags: ['Storefront'], summary: 'Public product detail', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } } } },
      '/storefront/orders': { post: { tags: ['Storefront'], summary: 'Create public order', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PublicOrderCreate' } } } }, responses: { 201: { description: 'Created' } } } },
      '/inventory-transactions': { get: { tags: ['Products'], summary: 'List inventory transactions', parameters: [ { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } }, { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1 } }, { name: 'productId', in: 'query', schema: { type: 'string' } }, { name: 'type', in: 'query', schema: { type: 'string', enum: ['add','remove','set','size_adjust'] } }, { name: 'size', in: 'query', schema: { type: 'string' } }, { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date-time' } }, { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date-time' } } ], responses: { 200: { description: 'OK' } } } },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec };
