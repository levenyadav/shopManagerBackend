const InventoryTransaction = require('../models/InventoryTransaction');
const { formatResponse, parsePagination, parseSort } = require('../utils/helpers');

class InventoryController {
  async getTransactions(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const sort = parseSort(req.query.sortBy, { createdAt: -1 });
      const { productId, type, dateFrom, dateTo, size } = req.query;
      const q = { shopId: req.shopId };
      if (productId) q.productId = productId;
      if (type) q.type = type;
      if (size) q.size = size;
      if (dateFrom || dateTo) {
        q.createdAt = {};
        if (dateFrom) q.createdAt.$gte = new Date(dateFrom);
        if (dateTo) q.createdAt.$lte = new Date(dateTo);
      }

      const [items, total] = await Promise.all([
        InventoryTransaction.find(q).sort(sort).skip(skip).limit(limit).lean(),
        InventoryTransaction.countDocuments(q)
      ]);

      res.json(formatResponse(true, 'Inventory transactions', items, { page, limit, total, pages: Math.ceil(total / limit) }));
    } catch (err) { next(err); }
  }
}

module.exports = new InventoryController();
