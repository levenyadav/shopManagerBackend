const service = require('../services/metalRateService');
const { formatResponse } = require('../../../utils/helpers');

class MetalRateController {
  async list(req, res, next) {
    try {
      const rates = await service.list(req.shopId, req.query);
      res.json(formatResponse(true, 'Metal rates fetched', rates));
    } catch (err) { next(err); }
  }

  async create(req, res, next) {
    try {
      const rate = await service.create(req.shopId, req.body);
      res.status(201).json(formatResponse(true, 'Metal rate created', rate));
    } catch (err) { next(err); }
  }

  async latest(req, res, next) {
    try {
      const { metalType, purity } = req.query;
      const rate = await service.latest(req.shopId, metalType, purity);
      res.json(formatResponse(true, 'Latest metal rate', rate));
    } catch (err) { next(err); }
  }
}

module.exports = new MetalRateController();

