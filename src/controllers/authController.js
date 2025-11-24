const authService = require('../services/authService');
const { formatResponse } = require('../utils/helpers');
const OtpToken = require('../models/OtpToken');
const crypto = require('crypto');
const { generateOTP } = require('../utils/helpers');
const { sendEmail, welcomeEmailHtml, otpEmailHtml } = require('../services/notificationService');

class AuthController {
  // Register new shop
  async register(req, res, next) {
    try {
      const result = await authService.registerShop(req.body, req.body);

      if (result.user.email) {
        const html = welcomeEmailHtml(result.shop, result.user);
        await sendEmail(result.user.email, 'Welcome to your store', html);
      }

      res.status(201).json(formatResponse(
        true,
        'Shop registered successfully',
        {
          shop: result.shop,
          user: result.user,
          token: result.token,
          refreshToken: result.refreshToken
        }
      ));
    } catch (error) {
      next(error);
    }
  }

  async sendOtp(req, res, next) {
    try {
      const { email, phone, purpose = 'reset_password' } = req.body;
      const channel = email ? 'email' : 'phone';
      const value = email || phone;
      if (!value) return res.status(400).json(formatResponse(false, 'Email or phone is required'));
      const code = generateOTP(6);
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await OtpToken.deleteMany({ channel, value, purpose });
      await OtpToken.create({ channel, value, codeHash, purpose, expiresAt, shopId: req.user?.shopId?._id });
      if (email) {
        const html = otpEmailHtml(req.user?.shopId || { name: 'Your Store' }, code);
        await sendEmail(email, 'Your OTP', html);
      }
      res.json(formatResponse(true, 'OTP sent'));
    } catch (error) { next(error); }
  }

  async verifyOtp(req, res, next) {
    try {
      const { email, phone, otp, purpose = 'reset_password' } = req.body;
      const channel = email ? 'email' : 'phone';
      const value = email || phone;
      const token = await OtpToken.findOne({ channel, value, purpose });
      if (!token) return res.status(400).json(formatResponse(false, 'OTP not found'));
      if (token.expiresAt < new Date()) return res.status(400).json(formatResponse(false, 'OTP expired'));
      const codeHash = crypto.createHash('sha256').update(otp).digest('hex');
      if (codeHash !== token.codeHash) return res.status(400).json(formatResponse(false, 'Invalid OTP'));
      await OtpToken.deleteOne({ _id: token._id });
      res.json(formatResponse(true, 'OTP verified'));
    } catch (error) { next(error); }
  }

  async resetPassword(req, res, next) {
    try {
      const { email, phone, newPassword, otp } = req.body;
      const channel = email ? 'email' : 'phone';
      const value = email || phone;
      const token = await OtpToken.findOne({ channel, value, purpose: 'reset_password' });
      if (!token) return res.status(400).json(formatResponse(false, 'OTP not found'));
      if (token.expiresAt < new Date()) return res.status(400).json(formatResponse(false, 'OTP expired'));
      const codeHash = crypto.createHash('sha256').update(otp).digest('hex');
      if (codeHash !== token.codeHash) return res.status(400).json(formatResponse(false, 'Invalid OTP'));
      await OtpToken.deleteOne({ _id: token._id });
      const idOrPhone = phone || email;
      const result = await authService.resetPassword(idOrPhone, newPassword);
      res.json(formatResponse(true, result.message));
    } catch (error) { next(error); }
  }

  // Login
  async login(req, res, next) {
    try {
      const { phone, password } = req.body;
      const result = await authService.login(phone, password);

      res.json(formatResponse(
        true,
        'Login successful',
        result
      ));
    } catch (error) {
      next(error);
    }
  }

  // Refresh token
  async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return res.status(400).json(formatResponse(
          false,
          'Refresh token is required'
        ));
      }

      const result = await authService.refreshToken(refreshToken);

      res.json(formatResponse(
        true,
        'Token refreshed successfully',
        result
      ));
    } catch (error) {
      next(error);
    }
  }

  // Get current user
  async getMe(req, res, next) {
    try {
      res.json(formatResponse(
        true,
        'User fetched successfully',
        {
          user: {
            id: req.user._id,
            name: req.user.name,
            phone: req.user.phone,
            email: req.user.email,
            role: req.user.role,
            permissions: req.user.permissions,
            shop: {
              id: req.user.shopId._id,
              name: req.user.shopId.name,
              settings: req.user.shopId.settings,
              storeType: req.user.shopId.storeType,
              subscription: req.user.shopId.subscription
            }
          }
        }
      ));
    } catch (error) {
      next(error);
    }
  }

  // Change password
  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await authService.changePassword(
        req.user._id,
        currentPassword,
        newPassword
      );

      res.json(formatResponse(
        true,
        result.message
      ));
    } catch (error) {
      next(error);
    }
  }

  // Logout (client-side token removal)
  async logout(req, res, next) {
    try {
      // In a more complex setup, you might want to blacklist the token
      res.json(formatResponse(
        true,
        'Logged out successfully'
      ));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
