const Customer = require('../models/Customer');
const { sendSuccess, sendError } = require('../utils/response');

// @desc    Get all customers
// @route   GET /api/customers
// @access  Private
exports.getCustomers = async (req, res) => {
  try {
    const { search, isActive } = req.query;
    
    let query = {};

    // Search by name, phone or email
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const customers = await Customer.find(query).sort({ name: 1 });

    sendSuccess(res, customers);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get single customer
// @route   GET /api/customers/:id
// @access  Private
exports.getCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return sendError(res, 'Customer not found', 404);
    }

    sendSuccess(res, customer);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get customer by phone
// @route   GET /api/customers/phone/:phone
// @access  Private
exports.getCustomerByPhone = async (req, res) => {
  try {
    const customer = await Customer.findOne({ phone: req.params.phone });

    if (!customer) {
      return sendError(res, 'Customer not found', 404);
    }

    sendSuccess(res, customer);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Create new customer
// @route   POST /api/customers
// @access  Private
exports.createCustomer = async (req, res) => {
  try {
    // Check if customer with phone already exists
    const existingCustomer = await Customer.findOne({ phone: req.body.phone });
    
    if (existingCustomer) {
      return sendError(res, 'Customer with this phone number already exists', 400);
    }

    const customer = await Customer.create(req.body);
    sendSuccess(res, customer, 'Customer created successfully', 201);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Update customer
// @route   PUT /api/customers/:id
// @access  Private
exports.updateCustomer = async (req, res) => {
  try {
    let customer = await Customer.findById(req.params.id);

    if (!customer) {
      return sendError(res, 'Customer not found', 404);
    }

    // If updating phone, check if new phone already exists
    if (req.body.phone && req.body.phone !== customer.phone) {
      const phoneExists = await Customer.findOne({ phone: req.body.phone });
      if (phoneExists) {
        return sendError(res, 'Customer with this phone number already exists', 400);
      }
    }

    customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    sendSuccess(res, customer, 'Customer updated successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Delete customer
// @route   DELETE /api/customers/:id
// @access  Private (Admin)
exports.deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return sendError(res, 'Customer not found', 404);
    }

    await customer.deleteOne();
    sendSuccess(res, {}, 'Customer deleted successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Add loyalty points
// @route   PATCH /api/customers/:id/loyalty
// @access  Private
exports.addLoyaltyPoints = async (req, res) => {
  try {
    const { points } = req.body;

    if (!points || points < 0) {
      return sendError(res, 'Please provide valid points', 400);
    }

    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return sendError(res, 'Customer not found', 404);
    }

    customer.loyaltyPoints += points;
    await customer.save();

    sendSuccess(res, customer, 'Loyalty points added successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Redeem loyalty points
// @route   PATCH /api/customers/:id/redeem
// @access  Private
exports.redeemLoyaltyPoints = async (req, res) => {
  try {
    const { points } = req.body;

    if (!points || points < 0) {
      return sendError(res, 'Please provide valid points', 400);
    }

    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return sendError(res, 'Customer not found', 404);
    }

    if (customer.loyaltyPoints < points) {
      return sendError(res, 'Insufficient loyalty points', 400);
    }

    customer.loyaltyPoints -= points;
    await customer.save();

    sendSuccess(res, customer, 'Loyalty points redeemed successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get top customers by spending
// @route   GET /api/customers/top
// @access  Private
exports.getTopCustomers = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const customers = await Customer.find({ isActive: true })
      .sort({ totalSpent: -1 })
      .limit(limit);

    sendSuccess(res, customers);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};