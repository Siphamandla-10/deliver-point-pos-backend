const mongoose = require('mongoose');

const TransactionItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  },
  taxable: {
    type: Boolean,
    default: true
  },
  taxRate: {
    type: Number,
    default: 15,
    min: [0, 'Tax rate cannot be negative']
  },
  subtotal: {
    type: Number,
    required: true
  },
  tax: {
    type: Number,
    default: 0
  },
  total: {
    type: Number,
    required: true
  }
});

const TransactionSchema = new mongoose.Schema({
  transactionNumber: {
    type: String,
    required: false, // Will be auto-generated in pre-save hook
    unique: true,
    sparse: true // Allows multiple null values during creation
  },
  items: {
    type: [TransactionItemSchema],
    required: true,
    validate: {
      validator: function(items) {
        return items && items.length > 0;
      },
      message: 'Transaction must have at least one item'
    }
  },
  subtotal: {
    type: Number,
    required: true,
    min: [0, 'Subtotal cannot be negative']
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'Discount cannot be negative']
  },
  discountType: {
    type: String,
    enum: ['amount', 'percentage'],
    default: 'amount'
  },
  tax: {
    type: Number,
    required: true,
    min: [0, 'Tax cannot be negative']
  },
  total: {
    type: Number,
    required: true,
    min: [0, 'Total cannot be negative']
  },
  paymentMethod: {
    type: String,
    required: true,
    enum: {
      values: ['cash', 'card', 'mobile', 'check'],
      message: '{VALUE} is not a valid payment method'
    },
    default: 'cash'
  },
  amountPaid: {
    type: Number,
    required: true,
    min: [0, 'Amount paid cannot be negative']
  },
  change: {
    type: Number,
    default: 0,
    min: [0, 'Change cannot be negative']
  },
  cashier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cashierName: {
    type: String,
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    default: null
  },
  customerName: {
    type: String,
    default: 'Walk-in'
  },
  status: {
    type: String,
    enum: {
      values: ['pending', 'completed', 'refunded', 'void'],
      message: '{VALUE} is not a valid status'
    },
    default: 'pending'
  },
  refundReason: {
    type: String,
    default: null
  },
  refundedAt: {
    type: Date,
    default: null
  },
  voidedAt: {
    type: Date,
    default: null
  },
  comment: {
    type: String,
    trim: true,
    maxlength: [500, 'Comment cannot exceed 500 characters']
  }
}, {
  timestamps: true
});

// Create indexes for faster searches
TransactionSchema.index({ transactionNumber: 1 });
TransactionSchema.index({ cashier: 1 });
TransactionSchema.index({ customer: 1 });
TransactionSchema.index({ status: 1 });
TransactionSchema.index({ createdAt: -1 });
TransactionSchema.index({ paymentMethod: 1 });

// Generate transaction number before saving
TransactionSchema.pre('save', async function(next) {
  if (!this.transactionNumber) {
    try {
      const date = new Date();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      
      // Count today's transactions to get sequential number
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));
      
      const count = await this.constructor.countDocuments({
        createdAt: { $gte: startOfDay, $lte: endOfDay }
      });
      
      const sequence = String(count + 1).padStart(4, '0');
      this.transactionNumber = `TXN-${year}${month}${day}-${sequence}`;
      
      console.log('Generated transaction number:', this.transactionNumber);
    } catch (error) {
      console.error('Error generating transaction number:', error);
      return next(error);
    }
  }
  next();
});

// Virtual for total items
TransactionSchema.virtual('totalItems').get(function() {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

// Virtual to check if refundable (within 30 days)
TransactionSchema.virtual('isRefundable').get(function() {
  if (this.status !== 'completed') return false;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return this.createdAt > thirtyDaysAgo;
});

// Method to refund transaction
TransactionSchema.methods.refund = async function(reason) {
  if (this.status !== 'completed') {
    throw new Error('Only completed transactions can be refunded');
  }
  
  if (!this.isRefundable) {
    throw new Error('Transaction is no longer refundable (30 days limit)');
  }
  
  this.status = 'refunded';
  this.refundReason = reason;
  this.refundedAt = new Date();
  
  await this.save();
  return this;
};

// Method to void transaction
TransactionSchema.methods.void = async function() {
  if (this.status === 'void') {
    throw new Error('Transaction already voided');
  }
  
  this.status = 'void';
  this.voidedAt = new Date();
  
  await this.save();
  return this;
};

// Static method to get sales summary
TransactionSchema.statics.getSalesSummary = async function(startDate, endDate) {
  const match = { status: 'completed' };
  
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate);
    if (endDate) match.createdAt.$lte = new Date(endDate);
  }
  
  const result = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalTransactions: { $sum: 1 },
        totalSales: { $sum: '$total' },
        totalTax: { $sum: '$tax' },
        totalDiscount: { $sum: '$discount' },
        averageTransaction: { $avg: '$total' }
      }
    }
  ]);
  
  return result[0] || {
    totalTransactions: 0,
    totalSales: 0,
    totalTax: 0,
    totalDiscount: 0,
    averageTransaction: 0
  };
};

// Static method to get payment method breakdown
TransactionSchema.statics.getPaymentMethodBreakdown = async function(startDate, endDate) {
  const match = { status: 'completed' };
  
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate);
    if (endDate) match.createdAt.$lte = new Date(endDate);
  }
  
  const result = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$paymentMethod',
        count: { $sum: 1 },
        total: { $sum: '$total' }
      }
    },
    { $sort: { total: -1 } }
  ]);
  
  return result;
};

// Static method to get top selling items
TransactionSchema.statics.getTopSellingItems = async function(limit = 10, startDate, endDate) {
  const match = { status: 'completed' };
  
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate);
    if (endDate) match.createdAt.$lte = new Date(endDate);
  }
  
  const result = await this.aggregate([
    { $match: match },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        productName: { $first: '$items.productName' },
        totalQuantity: { $sum: '$items.quantity' },
        totalRevenue: { $sum: '$items.total' }
      }
    },
    { $sort: { totalQuantity: -1 } },
    { $limit: limit }
  ]);
  
  return result;
};

// Static method to get cashier performance
TransactionSchema.statics.getCashierPerformance = async function(cashierId, startDate, endDate) {
  const match = {
    cashier: mongoose.Types.ObjectId(cashierId),
    status: 'completed'
  };
  
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate);
    if (endDate) match.createdAt.$lte = new Date(endDate);
  }
  
  const result = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalTransactions: { $sum: 1 },
        totalSales: { $sum: '$total' },
        averageTransaction: { $avg: '$total' }
      }
    }
  ]);
  
  return result[0] || {
    totalTransactions: 0,
    totalSales: 0,
    averageTransaction: 0
  };
};

// Ensure virtuals are included when converting to JSON
TransactionSchema.set('toJSON', { virtuals: true });
TransactionSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Transaction', TransactionSchema);