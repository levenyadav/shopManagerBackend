const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Generate unique order number
const generateOrderNumber = (shopId) => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ORD${year}${month}${random}`;
};

// Generate receipt number
const generateReceiptNumber = () => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 100).toString().padStart(2, '0');
  return `RCP${timestamp}${random}`;
};

// Format currency
const formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency
  }).format(amount);
};

// Parse pagination parameters
const parsePagination = (query) => {
  const page = parseInt(query.page) || 1;
  const limit = Math.min(parseInt(query.limit) || 20, 100);
  const skip = (page - 1) * limit;
  
  return { page, limit, skip };
};

// Build sort object from query
const parseSort = (sortBy, defaultSort = { createdAt: -1 }) => {
  if (!sortBy) return defaultSort;
  
  const [field, order] = sortBy.split(':');
  return { [field]: order === 'asc' ? 1 : -1 };
};

// Format API response
const formatResponse = (success, message, data = null, meta = null) => {
  const response = { success, message };
  if (data !== null) response.data = data;
  if (meta !== null) response.meta = meta;
  return response;
};

// Calculate date range
const getDateRange = (period) => {
  const end = new Date();
  const start = new Date();
  
  switch(period) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      break;
    case 'week':
      start.setDate(end.getDate() - 7);
      break;
    case 'month':
      start.setMonth(end.getMonth() - 1);
      break;
    case 'quarter':
      start.setMonth(end.getMonth() - 3);
      break;
    case 'year':
      start.setFullYear(end.getFullYear() - 1);
      break;
    default:
      start.setMonth(end.getMonth() - 1);
  }
  
  return { start, end };
};

// Generate random OTP
const generateOTP = (length = 6) => {
  return crypto.randomInt(Math.pow(10, length - 1), Math.pow(10, length)).toString();
};

// Mask phone number
const maskPhone = (phone) => {
  if (!phone || phone.length < 10) return phone;
  return phone.slice(0, 2) + 'XX' + phone.slice(4, 6) + 'XX' + phone.slice(-2);
};

// Calculate percentage
const calculatePercentage = (value, total) => {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
};

// Group array by key
const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    (result[item[key]] = result[item[key]] || []).push(item);
    return result;
  }, {});
};

module.exports = {
  generateOrderNumber,
  generateReceiptNumber,
  formatCurrency,
  parsePagination,
  parseSort,
  formatResponse,
  getDateRange,
  generateOTP,
  maskPhone,
  calculatePercentage,
  groupBy,
  ensureDir: (dirPath) => {
    fs.mkdirSync(dirPath, { recursive: true });
  },
  buildPublicUrl: (req, relativePath) => {
    const rel = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
    return `${req.protocol}://${req.get('host')}/uploads/${rel}`;
  },
  joinUploadPath: (...segments) => {
    return path.join(__dirname, '..', 'uploads', ...segments);
  },
  uploadsRelativePathFromUrl: (url) => {
    if (!url) return null;
    const idx = url.indexOf('/uploads/');
    if (idx === -1) return null;
    return url.slice(idx + '/uploads/'.length);
  }
};
