const Transaction = require('../models/Transaction');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const { sendSuccess, sendError, sendNotFound, sendPaginatedResponse } = require('../utils/response');

// @desc    Get all transactions
// @route   GET /api/transactions
// @access  Private
exports.getTransactions = async (req, res, next) => {
  try {
    const { 
      status, 
      paymentMethod, 
      cashier, 
      customer,
      startDate, 
      endDate,
      page = 1,
      limit = 20
    } = req.query;

    // Build query
    const query = {};

    if (status) query.status = status;
    if (paymentMethod) query.paymentMethod = paymentMethod;
    if (cashier) query.cashier = cashier;
    if (customer) query.customer = customer;

    // Date range filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Pagination
    const skip = (page - 1) * limit;
    const total = await Transaction.countDocuments(query);

    // Get transactions
    const transactions = await Transaction.find(query)
      .populate('cashier', 'name email')
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    sendPaginatedResponse(
      res,
      transactions,
      parseInt(page),
      parseInt(limit),
      total,
      'Transactions retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
};

// @desc    Get single transaction
// @route   GET /api/transactions/:id
// @access  Private
exports.getTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('cashier', 'name email')
      .populate('customer', 'name phone email')
      .populate('items.product', 'name sku barcode');

    if (!transaction) {
      return sendNotFound(res, 'Transaction');
    }

    sendSuccess(res, transaction, 'Transaction retrieved successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get transaction by transaction number
// @route   GET /api/transactions/number/:transactionNumber
// @access  Private
exports.getTransactionByNumber = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({
      transactionNumber: req.params.transactionNumber
    })
      .populate('cashier', 'name email')
      .populate('customer', 'name phone email')
      .populate('items.product', 'name sku barcode');

    if (!transaction) {
      return sendNotFound(res, 'Transaction');
    }

    sendSuccess(res, transaction, 'Transaction retrieved successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Create new transaction
// @route   POST /api/transactions
// @access  Private
exports.createTransaction = async (req, res, next) => {
  try {
    const {
      items,
      subtotal,
      discount,
      discountType,
      tax,
      total,
      paymentMethod,
      amountPaid,
      change,
      customer,
      comment
    } = req.body;

    // Validate stock availability
    for (const item of items) {
      const product = await Product.findById(item.product);
      
      if (!product) {
        return sendError(res, `Product not found: ${item.productName}`, 404);
      }

      if (product.stock < item.quantity) {
        return sendError(
          res,
          `Insufficient stock for ${product.name}. Available: ${product.stock}`,
          400
        );
      }
    }

    // Create transaction
    const transaction = await Transaction.create({
      items,
      subtotal,
      discount,
      discountType,
      tax,
      total,
      paymentMethod,
      amountPaid,
      change,
      cashier: req.user._id,
      cashierName: req.user.name,
      customer: customer || null,
      customerName: customer ? (await Customer.findById(customer))?.name || 'Walk-in' : 'Walk-in',
      comment,
      status: 'completed'
    });

    // Deduct stock
    for (const item of items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: -item.quantity } }
      );
    }

    // Update customer stats if customer exists
    if (customer) {
      const customerDoc = await Customer.findById(customer);
      if (customerDoc) {
        const loyaltyPointsEarned = Math.floor(total / 10);
        await customerDoc.updatePurchaseStats(total);
      }
    }

    // Populate transaction
    await transaction.populate('cashier', 'name email');
    if (customer) {
      await transaction.populate('customer', 'name phone');
    }

    sendSuccess(res, transaction, 'Transaction completed successfully', 201);
  } catch (error) {
    next(error);
  }
};

// @desc    Refund transaction
// @route   PUT /api/transactions/:id/refund
// @access  Private (Manager/Admin)
exports.refundTransaction = async (req, res, next) => {
  try {
    const { refundReason } = req.body;

    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return sendNotFound(res, 'Transaction');
    }

    if (transaction.status !== 'completed') {
      return sendError(res, 'Only completed transactions can be refunded', 400);
    }

    // Check if refundable (within 30 days)
    if (!transaction.isRefundable) {
      return sendError(res, 'Transaction is no longer refundable (30 days limit)', 400);
    }

    // Refund transaction
    await transaction.refund(refundReason);

    // Restore stock
    for (const item of transaction.items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: item.quantity } }
      );
    }

    // Update customer stats if customer exists
    if (transaction.customer) {
      const customer = await Customer.findById(transaction.customer);
      if (customer) {
        const pointsToDeduct = Math.floor(transaction.total / 10);
        await customer.reversePurchase(transaction.total, pointsToDeduct);
      }
    }

    sendSuccess(res, transaction, 'Transaction refunded successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Void transaction
// @route   PUT /api/transactions/:id/void
// @access  Private (Admin only)
exports.voidTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return sendNotFound(res, 'Transaction');
    }

    if (transaction.status === 'void') {
      return sendError(res, 'Transaction already voided', 400);
    }

    // Void transaction
    await transaction.void();

    // Restore stock if not already refunded
    if (transaction.status !== 'refunded') {
      for (const item of transaction.items) {
        await Product.findByIdAndUpdate(
          item.product,
          { $inc: { stock: item.quantity } }
        );
      }
    }

    sendSuccess(res, transaction, 'Transaction voided successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get sales report
// @route   GET /api/transactions/reports/sales
// @access  Private
exports.getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    const summary = await Transaction.getSalesSummary(start, end);
    const paymentBreakdown = await Transaction.getPaymentMethodBreakdown(start, end);
    const topProducts = await Transaction.getTopSellingItems(10, start, end);

    sendSuccess(res, {
      summary,
      paymentBreakdown,
      topProducts,
      period: {
        startDate: start,
        endDate: end
      }
    }, 'Sales report generated successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get cashier transactions
// @route   GET /api/transactions/cashier/:cashierId
// @access  Private
exports.getCashierTransactions = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const query = {
      cashier: req.params.cashierId,
      status: 'completed'
    };

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(query).sort({ createdAt: -1 });
    const performance = await Transaction.getCashierPerformance(
      req.params.cashierId,
      startDate ? new Date(startDate) : null,
      endDate ? new Date(endDate) : null
    );

    sendSuccess(res, {
      transactions,
      performance
    }, 'Cashier transactions retrieved successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get top selling products
// @route   GET /api/transactions/reports/top-products
// @access  Private
exports.getTopProducts = async (req, res, next) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;

    const topProducts = await Transaction.getTopSellingItems(
      parseInt(limit),
      startDate ? new Date(startDate) : null,
      endDate ? new Date(endDate) : null
    );

    sendSuccess(res, topProducts, 'Top products retrieved successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get transaction statistics
// @route   GET /api/transactions/stats
// @access  Private
exports.getTransactionStats = async (req, res, next) => {
  try {
    // Today's transactions
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todayStats = await Transaction.getSalesSummary(todayStart, todayEnd);

    // Overall stats
    const overallStats = await Transaction.getSalesSummary();

    // Payment method breakdown
    const paymentBreakdown = await Transaction.getPaymentMethodBreakdown(todayStart, todayEnd);

    sendSuccess(res, {
      today: todayStats,
      overall: overallStats,
      paymentBreakdown
    }, 'Transaction statistics retrieved successfully');
  } catch (error) {
    next(error);
  }
};