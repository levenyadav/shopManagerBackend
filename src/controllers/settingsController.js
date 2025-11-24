const { formatResponse } = require('../utils/helpers');
const { getSettings, updateSettings } = require('../services/settingsService');

class SettingsController {
  async get(req, res, next) {
    try {
      const data = await getSettings(req.shopId);
      res.json(formatResponse(true, 'Settings fetched', data));
    } catch (err) { next(err); }
  }

  async update(req, res, next) {
    try {
      const updated = await updateSettings(req.shopId, req.body);
      res.json(formatResponse(true, 'Settings updated', updated));
    } catch (err) { next(err); }
  }
}

module.exports = new SettingsController();

