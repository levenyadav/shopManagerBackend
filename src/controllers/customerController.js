const Customer = require('../models/Customer');
const Order = require('../models/Order');
const { formatResponse, parsePagination, parseSort } = require('../utils/helpers');

class CustomerController {
  // Get all customers with pagination and search
  async getCustomers(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { search, tags, sortBy } = req.query;
      const sort = parseSort(sortBy);

      // Build query
      const query = { shopId: req.shopId, isActive: true };
      
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }
      
      if (tags) {
        const tagArray = tags.split(',').map(tag => tag.trim());
        query.tags = { $in: tagArray };
      }

      // Execute query
      const [customers, total] = await Promise.all([
        Customer.find(query)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .select('-__v'),
        Customer.countDocuments(query)
      ]);

      res.json(formatResponse(
        true,
        'Customers fetched successfully',
        customers,
        {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      ));
    } catch (error) {
      next(error);
    }
  }

  // Get single customer with order history
  async getCustomer(req, res, next) {
    try {
      const customer = await Customer.findOne({
        _id: req.params.id,
        shopId: req.shopId
      });

      if (!customer) {
        return res.status(404).json(formatResponse(
          false,
          'Customer not found'
        ));
      }

      // Get recent orders
      const recentOrders = await Order.find({
        shopId: req.shopId,
        customerId: customer._id
      })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('orderNumber totalAmount status deliveryDate createdAt');

      res.json(formatResponse(
        true,
        'Customer fetched successfully',
        {
          customer,
          recentOrders
        }
      ));
    } catch (error) {
      next(error);
    }
  }

  // Create new customer
  async createCustomer(req, res, next) {
    try {
      // Check for duplicate phone
      const existingCustomer = await Customer.findOne({
        shopId: req.shopId,
        phone: req.body.phone
      });

      if (existingCustomer) {
        return res.status(400).json(formatResponse(
          false,
          'Customer with this phone number already exists'
        ));
      }

      const customer = await Customer.create({
        ...req.body,
        shopId: req.shopId
      });

      res.status(201).json(formatResponse(
        true,
        'Customer created successfully',
        customer
      ));
    } catch (error) {
      next(error);
    }
  }

  // Update customer
  async updateCustomer(req, res, next) {
    try {
      // Check if phone is being updated and is unique
      if (req.body.phone) {
        const existingCustomer = await Customer.findOne({
          shopId: req.shopId,
          phone: req.body.phone,
          _id: { $ne: req.params.id }
        });

        if (existingCustomer) {
          return res.status(400).json(formatResponse(
            false,
            'Another customer with this phone number already exists'
          ));
        }
      }

      const customer = await Customer.findOneAndUpdate(
        {
          _id: req.params.id,
          shopId: req.shopId
        },
        req.body,
        {
          new: true,
          runValidators: true
        }
      );

      if (!customer) {
        return res.status(404).json(formatResponse(
          false,
          'Customer not found'
        ));
      }

      res.json(formatResponse(
        true,
        'Customer updated successfully',
        customer
      ));
    } catch (error) {
      next(error);
    }
  }

  // Update customer measurements
  async updateMeasurements(req, res, next) {
    try {
      const { type } = req.params;
      const measurements = req.body;

      const customer = await Customer.findOneAndUpdate(
        {
          _id: req.params.id,
          shopId: req.shopId
        },
        {
          $set: {
            [`measurements.${type}`]: {
              ...measurements,
              updatedAt: new Date()
            }
          }
        },
        {
          new: true,
          runValidators: true
        }
      );

      if (!customer) {
        return res.status(404).json(formatResponse(
          false,
          'Customer not found'
        ));
      }

      res.json(formatResponse(
        true,
        'Measurements updated successfully',
        customer
      ));
    } catch (error) {
      next(error);
    }
  }

  // Delete customer (soft delete)
  async deleteCustomer(req, res, next) {
    try {
      // Check if customer has pending orders
      const pendingOrders = await Order.countDocuments({
        shopId: req.shopId,
        customerId: req.params.id,
        status: { $in: ['pending', 'in_progress'] }
      });

      if (pendingOrders > 0) {
        return res.status(400).json(formatResponse(
          false,
          `Cannot delete customer with ${pendingOrders} pending orders`
        ));
      }

      const customer = await Customer.findOneAndUpdate(
        {
          _id: req.params.id,
          shopId: req.shopId
        },
        {
          isActive: false
        },
        {
          new: true
        }
      );

      if (!customer) {
        return res.status(404).json(formatResponse(
          false,
          'Customer not found'
        ));
      }

      res.json(formatResponse(
        true,
        'Customer deleted successfully'
      ));
    } catch (error) {
      next(error);
    }
  }

  // Search customers
  async searchCustomers(req, res, next) {
    try {
      const { q } = req.query;
      
      if (!q || q.length < 2) {
        return res.json(formatResponse(
          true,
          'Search results',
          []
        ));
      }

      const customers = await Customer.find({
        shopId: req.shopId,
        isActive: true,
        $or: [
          { name: { $regex: q, $options: 'i' } },
          { phone: { $regex: q, $options: 'i' } }
        ]
      })
        .limit(10)
        .select('name phone email');

      res.json(formatResponse(
        true,
        'Search results',
        customers
      ));
    } catch (error) {
      next(error);
    }
  }

  // Get customer statistics
  async getCustomerStats(req, res, next) {
    try {
      const customer = await Customer.findOne({
        _id: req.params.id,
        shopId: req.shopId
      });

      if (!customer) {
        return res.status(404).json(formatResponse(
          false,
          'Customer not found'
        ));
      }

      const stats = await Order.aggregate([
        {
          $match: {
            shopId: req.shopId,
            customerId: customer._id
          }
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalSpent: { $sum: '$totalAmount' },
            averageOrderValue: { $avg: '$totalAmount' },
            lastOrderDate: { $max: '$createdAt' }
          }
        }
      ]);

      res.json(formatResponse(
        true,
        'Customer statistics fetched successfully',
        stats[0] || {
          totalOrders: 0,
          totalSpent: 0,
          averageOrderValue: 0,
          lastOrderDate: null
        }
      ));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CustomerController();