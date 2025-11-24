const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Shop = require('../models/Shop');
const User = require('../models/User');
const { JWT_SECRET, JWT_EXPIRE } = require('../config/environment');
const storeRegistry = require('../storeTypes/registry');

class AuthService {
  // Generate JWT token
  generateToken(userId) {
    return jwt.sign(
      { id: userId },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRE }
    );
  }

  // Generate refresh token
  generateRefreshToken(userId) {
    return jwt.sign(
      { id: userId, type: 'refresh' },
      JWT_SECRET,
      { expiresIn: '90d' }
    );
  }

  // Register new shop
  async registerShop(shopData, userData) {
    // Check if shop already exists
    const existingShop = await Shop.findOne({ phone: shopData.phone });
    if (existingShop) {
      throw new Error('Shop with this phone number already exists');
    }

    // Check if user already exists
    const existingUser = await User.findOne({ phone: userData.phone });
    if (existingUser) {
      throw new Error('User with this phone number already exists');
    }

    // Create shop
    const storeType = shopData.storeType && ['boutique','jewelry'].includes(shopData.storeType)
      ? shopData.storeType
      : 'boutique';
    const config = storeRegistry.getConfig(storeType);
    const shop = await Shop.create({
      name: shopData.shopName,
      ownerName: shopData.ownerName,
      phone: shopData.phone,
      email: shopData.email,
      address: shopData.address,
      storeType,
      storeConfig: {
        features: {
          ...config.features,
          productTypes: config.productTypes,
          orderWorkflows: (config.orderStatuses || config.orderTypes),
          measurementTypes: config.measurementTypes || [],
          inventoryUnits: config.inventoryUnits,
        },
        storeSettings: {}
      },
      settings: {
        currency: 'INR',
        language: 'en',
        whatsappEnabled: false,
        autoReminders: true
      },
      subscription: {
        plan: 'free',
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        limits: {
          customers: 100,
          orders: 500
        }
      }
    });

    // Create owner user
    const user = await User.create({
      shopId: shop._id,
      name: userData.ownerName,
      phone: userData.phone,
      email: userData.email,
      password: userData.password,
      role: 'owner',
      permissions: [], // Owner has all permissions by default
      isActive: true
    });

    // Generate tokens
    const token = this.generateToken(user._id);
    const refreshToken = this.generateRefreshToken(user._id);

    return {
      shop,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role
      },
      token,
      refreshToken
    };
  }

  // Login user
  async login(phone, password) {
    // Find user with shop
    const user = await User.findOne({ phone, isActive: true })
      .select('+password')
      .populate('shopId');
    
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Check if shop is active
    if (!user.shopId.isActive) {
      throw new Error('Shop account is deactivated');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate tokens
    const token = this.generateToken(user._id);
    const refreshToken = this.generateRefreshToken(user._id);

      return {
        user: {
          id: user._id,
          name: user.name,
          phone: user.phone,
          email: user.email,
          role: user.role,
          permissions: user.permissions,
          shop: {
            id: user.shopId._id,
            name: user.shopId.name,
            settings: user.shopId.settings,
            storeType: user.shopId.storeType
          }
        },
        token,
        refreshToken
      };
  }

  // Refresh token
  async refreshToken(refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, JWT_SECRET);
      
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid refresh token');
      }

      const user = await User.findById(decoded.id)
        .select('-password')
        .populate('shopId');

      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      const token = this.generateToken(user._id);
      const newRefreshToken = this.generateRefreshToken(user._id);

      return {
        token,
        refreshToken: newRefreshToken
      };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  // Change password
  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }

    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    user.password = newPassword;
    await user.save();

    return { message: 'Password changed successfully' };
  }

  // Reset password (simplified - in production, use OTP/email)
  async resetPassword(phone, newPassword) {
    const user = await User.findOne({ phone });
    
    if (!user) {
      throw new Error('User not found');
    }

    user.password = newPassword;
    await user.save();

    return { message: 'Password reset successfully' };
  }

  // Verify user permissions
  hasPermission(user, permission) {
    if (user.role === 'owner') return true;
    return user.permissions.includes(permission);
  }
}

module.exports = new AuthService();
