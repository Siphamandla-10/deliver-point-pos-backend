const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  transactionNumber: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  items: [{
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
  }],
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
    enum: {
      values: ['amount', 'percentage'],
      message: '{VALUE} is not a valid discount type'
    },
    default: 'amount'
  },
  tax: {
    type: Number,
    required: true,
    default: 0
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
      values: ['cash', 'card', 'check', 'mobile'],
      message: '{VALUE} is not a valid payment method'
    }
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
  status: {
    type: String,
    enum: {
      values: ['completed', 'refunded', 'void'],
      message: '{VALUE} is not a valid status'
    },
    default: 'completed',
    index: true
  },
  cashier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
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
  comment: {
    type: String,
    maxlength: [500, 'Comment cannot be more than 500 characters']
  },
  refundReason: {
    type: String,
    maxlength: [500, 'Refund reason cannot be more than 500 characters']
  },
  refundedAt: {
    type: Date
  },
  voidedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Generate transaction number before saving (TRX-YYYYMMDD-XXXXXX)
TransactionSchema.pre('save', async function(next) {
  if (this.isNew) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    // Get the start and end of today
    const startOfDay = new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = new Date(date.setHours(23, 59, 59, 999));
    
    // Count today's transactions
    const count = await this.constructor.countDocuments({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });
    
    // Generate sequence number (6 digits)
    const sequence = String(count + 1).padStart(6, '0');
    
    // Format: TRX-YYYYMMDD-XXXXXX
    this.transactionNumber = `TRX-${year}${month}${day}-${sequence}`;
  }
  next();
});

// Pre-save hook to update refunded/voided timestamps
TransactionSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    if (this.status === 'refunded' && !this.refundedAt) {
      this.refundedAt = new Date();
    } else if (this.status === 'void' && !this.voidedAt) {
      this.voidedAt = new Date();
    }
  }
  next();
});

// Create indexes for faster queries
TransactionSchema.index({ transactionNumber: 1 });
TransactionSchema.index({ createdAt: -1 });
TransactionSchema.index({ status: 1 });
TransactionSchema.index({ cashier: 1, createdAt: -1 });
TransactionSchema.index({ customer: 1, createdAt: -1 });
TransactionSchema.index({ paymentMethod: 1 });

// Compound index for date range queries
TransactionSchema.index({ status: 1, createdAt: -1 });

// Virtual for total items count
TransactionSchema.virtual('totalItems').get(function() {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

// Virtual for profit (requires product cost data)
TransactionSchema.virtual('profit').get(function() {
  // This would need product cost data to calculate
  // For now, return 0 - implement when needed
  return 0;
});

// Virtual for formatted transaction number
TransactionSchema.virtual('formattedNumber').get(function() {
  return this.transactionNumber;
});

// Virtual to check if refundable (completed and within time limit)
TransactionSchema.virtual('isRefundable').get(function() {
  if (this.status !== 'completed') return false;
  
  // Check if within 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  return this.createdAt > thirtyDaysAgo;
});

// Instance method to add comment
TransactionSchema.methods.addComment = async function(comment) {
  this.comment = comment;
  await this.save();
  return this;
};

// Instance method to refund
TransactionSchema.methods.refund = async function(reason) {
  if (this.status !== 'completed') {
    throw new Error('Only completed transactions can be refunded');
  }
  
  this.status = 'refunded';
  this.refundReason = reason;
  this.refundedAt = new Date();
  await this.save();
  return this;
};

// Instance method to void
TransactionSchema.methods.void = async function() {
  if (this.status === 'void') {
    throw new Error('Transaction already voided');
  }
  
  this.status = 'void';
  this.voidedAt = new Date();
  await this.save();
  return this;
};

// Static method to get today's transactions
TransactionSchema.statics.getTodayTransactions = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return this.find({
    createdAt: { $gte: today, $lt: tomorrow },
    status: 'completed'
  }).sort({ createdAt: -1 });
};

// Static method to get transactions by date range
TransactionSchema.statics.getByDateRange = function(startDate, endDate) {
  return this.find({
    createdAt: { $gte: startDate, $lte: endDate }
  }).sort({ createdAt: -1 });
};

// Static method to get sales summary
TransactionSchema.statics.getSalesSummary = async function(startDate, endDate) {
  const query = { status: 'completed' };
  
  if (startDate && endDate) {
    query.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  const result = await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        totalSales: { $sum: '$total' },
        totalTransactions: { $sum: 1 },
        totalDiscount: { $sum: '$discount' },
        totalTax: { $sum: '$tax' },
        averageTransaction: { $avg: '$total' },
        totalItems: { 
          $sum: { 
            $reduce: {
              input: '$items',
              initialValue: 0,
              in: { $add: ['$$value', '$$this.quantity'] }
            }
          }
        }
      }
    }
  ]);
  
  return result[0] || {
    totalSales: 0,
    totalTransactions: 0,
    totalDiscount: 0,
    totalTax: 0,
    averageTransaction: 0,
    totalItems: 0
  };
};

// Static method to get payment method breakdown
TransactionSchema.statics.getPaymentMethodBreakdown = async function(startDate, endDate) {
  const query = { status: 'completed' };
  
  if (startDate && endDate) {
    query.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  const result = await this.aggregate([
    { $match: query },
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
  const query = { status: 'completed' };
  
  if (startDate && endDate) {
    query.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  const result = await this.aggregate([
    { $match: query },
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
  const query = { 
    cashier: cashierId,
    status: 'completed'
  };
  
  if (startDate && endDate) {
    query.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  const result = await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        totalSales: { $sum: '$total' },
        totalTransactions: { $sum: 1 },
        averageTransaction: { $avg: '$total' }
      }
    }
  ]);
  
  return result[0] || {
    totalSales: 0,
    totalTransactions: 0,
    averageTransaction: 0
  };
};

// Ensure virtuals are included when converting to JSON
TransactionSchema.set('toJSON', { virtuals: true });
TransactionSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Transaction', TransactionSchema);