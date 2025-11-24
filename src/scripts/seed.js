require('dotenv').config();
const mongoose = require('mongoose');
const bcryptjs = require('bcryptjs');

// Import models
const Shop = require('../models/Shop');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Payment = require('../models/Payment');

// Sample data
const sampleShop = {
  name: 'Demo Boutique',
  ownerName: 'Demo Owner',
  phone: '9876543210',
  email: 'demo@boutique.com',
  address: {
    street: '123 Fashion Street',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001'
  },
  settings: {
    currency: 'INR',
    language: 'en',
    whatsappEnabled: true,
    autoReminders: true
  },
  subscription: {
    plan: 'premium',
    validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    limits: {
      customers: 1000,
      orders: 5000
    }
  }
};

const sampleCustomers = [
  {
    name: 'Priya Sharma',
    phone: '9876543211',
    email: 'priya@example.com',
    address: { city: 'Mumbai' },
    measurements: {
      suit: {
        chest: 36,
        waist: 32,
        hip: 38,
        shoulder: 14,
        suitLength: 28
      }
    },
    tags: ['VIP', 'Regular']
  },
  {
    name: 'Anjali Patel',
    phone: '9876543212',
    email: 'anjali@example.com',
    address: { city: 'Mumbai' },
    tags: ['New']
  },
  {
    name: 'Neha Singh',
    phone: '9876543213',
    address: { city: 'Mumbai' },
    measurements: {
      blouse: {
        chest: 34,
        waist: 30,
        shoulder: 13
      }
    },
    tags: ['Regular']
  }
];

const sampleProducts = [
  // Fabrics
  {
    type: 'fabric',
    code: 'FAB001',
    name: 'Pure Cotton - White',
    category: 'Cotton',
    costPrice: 250,
    sellingPrice: 400,
    stock: {
      quantity: 100,
      unit: 'meters',
      reorderLevel: 20
    },
    attributes: {
      color: 'White',
      material: 'Cotton',
      pattern: 'Plain'
    }
  },
  {
    type: 'fabric',
    code: 'FAB002',
    name: 'Silk Saree Material - Red',
    category: 'Silk',
    costPrice: 800,
    sellingPrice: 1200,
    stock: {
      quantity: 50,
      unit: 'meters',
      reorderLevel: 10
    },
    attributes: {
      color: 'Red',
      material: 'Silk',
      pattern: 'Traditional'
    }
  },
  // Ready-made items
  {
    type: 'readymade',
    code: 'RDY001',
    name: 'Designer Kurti - Blue',
    category: 'Kurti',
    costPrice: 600,
    sellingPrice: 1200,
    stock: {
      quantity: 25,
      unit: 'pieces',
      reorderLevel: 5,
      sizeWiseStock: new Map([
        ['S', 5],
        ['M', 10],
        ['L', 7],
        ['XL', 3]
      ])
    },
    attributes: {
      color: 'Blue',
      material: 'Cotton',
      brand: 'Fashion Hub',
      sizes: ['S', 'M', 'L', 'XL']
    }
  },
  {
    type: 'readymade',
    code: 'RDY002',
    name: 'Embroidered Dupatta',
    category: 'Dupatta',
    costPrice: 300,
    sellingPrice: 600,
    stock: {
      quantity: 15,
      unit: 'pieces',
      reorderLevel: 3
    },
    attributes: {
      color: 'Multi',
      material: 'Chiffon',
      pattern: 'Embroidered'
    }
  },
  // Materials
  {
    type: 'material',
    code: 'MAT001',
    name: 'Buttons - Pearl White',
    category: 'Buttons',
    costPrice: 2,
    sellingPrice: 5,
    stock: {
      quantity: 500,
      unit: 'pieces',
      reorderLevel: 100
    },
    attributes: {
      color: 'White',
      material: 'Plastic'
    }
  }
];

async function seedDatabase() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/boutique_manager');
    console.log('Connected to database');

    // Clear existing data
    console.log('Clearing existing data...');
    await Promise.all([
      Shop.deleteMany({}),
      User.deleteMany({}),
      Customer.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Payment.deleteMany({})
    ]);

    // Create shop
    console.log('Creating shop...');
    const shop = await Shop.create(sampleShop);

    // Create owner user
    console.log('Creating owner user...');
    const owner = await User.create({
      shopId: shop._id,
      name: 'Demo Owner',
      phone: '9876543210',
      email: 'demo@boutique.com',
      password: 'demo123',
      role: 'owner',
      permissions: [],
      isActive: true
    });

    // Create staff user
    console.log('Creating staff user...');
    const staff = await User.create({
      shopId: shop._id,
      name: 'Staff Member',
      phone: '9876543220',
      password: 'demo123',
      role: 'staff',
      permissions: [
        'view_orders', 'create_orders', 'edit_orders',
        'view_customers', 'create_customers', 'edit_customers',
        'view_inventory'
      ],
      isActive: true
    });

    // Create customers
    console.log('Creating customers...');
    const customers = await Customer.create(
      sampleCustomers.map(c => ({ ...c, shopId: shop._id }))
    );

    // Create products
    console.log('Creating products...');
    const products = await Product.create(
      sampleProducts.map(p => ({ ...p, shopId: shop._id }))
    );

    // Create sample orders
    console.log('Creating sample orders...');
    const orders = await Order.create([
      {
        shopId: shop._id,
        orderNumber: 'ORD202401001',
        customerId: customers[0]._id,
        items: [
          {
            type: 'custom',
            name: 'Custom Suit',
            quantity: 1,
            measurements: customers[0].measurements.suit,
            price: 2500,
            status: 'stitching'
          }
        ],
        totalAmount: 2500,
        paidAmount: 1000,
        status: 'in_progress',
        priority: 'normal',
        deliveryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdBy: owner._id,
        statusHistory: [
          {
            status: 'pending',
            date: new Date(),
            updatedBy: owner._id
          }
        ]
      },
      {
        shopId: shop._id,
        orderNumber: 'ORD202401002',
        customerId: customers[1]._id,
        items: [
          {
            productId: products[2]._id,
            type: 'readymade',
            name: products[2].name,
            quantity: 1,
            size: 'M',
            price: products[2].sellingPrice,
            status: 'ready'
          }
        ],
        totalAmount: products[2].sellingPrice,
        paidAmount: products[2].sellingPrice,
        status: 'delivered',
        priority: 'normal',
        deliveryDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        actualDeliveryDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        createdBy: owner._id,
        statusHistory: [
          {
            status: 'delivered',
            date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            updatedBy: owner._id
          }
        ]
      }
    ]);

    // Create sample payments
    console.log('Creating sample payments...');
    await Payment.create([
      {
        shopId: shop._id,
        orderId: orders[0]._id,
        customerId: customers[0]._id,
        amount: 1000,
        type: 'advance',
        method: 'cash',
        receiptNumber: 'RCP001',
        createdBy: owner._id
      },
      {
        shopId: shop._id,
        orderId: orders[1]._id,
        customerId: customers[1]._id,
        amount: products[2].sellingPrice,
        type: 'final',
        method: 'upi',
        transactionId: 'UPI123456',
        receiptNumber: 'RCP002',
        createdBy: owner._id
      }
    ]);

    console.log('\n✅ Database seeded successfully!\n');
    console.log('Demo Login Credentials:');
    console.log('------------------------');
    console.log('Owner Account:');
    console.log('  Phone: 9876543210');
    console.log('  Password: demo123');
    console.log('\nStaff Account:');
    console.log('  Phone: 9876543220');
    console.log('  Password: demo123');
    console.log('------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

// Run seed
seedDatabase();