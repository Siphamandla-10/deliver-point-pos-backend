const mongoose = require('mongoose');

const CustomerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    sparse: true, // Allows multiple null values
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  phone: {
    type: String,
    required: [true, 'Please add a phone number'],
    unique: true,
    trim: true,
    index: true
  },
  address: {
    street: {
      type: String,
      trim: true
    },
    city: {
      type: String,
      trim: true
    },
    state: {
      type: String,
      trim: true
    },
    zipCode: {
      type: String,
      trim: true
    },
    country: {
      type: String,
      trim: true,
      default: 'South Africa'
    }
  },
  loyaltyPoints: {
    type: Number,
    default: 0,
    min: [0, 'Loyalty points cannot be negative']
  },
  totalSpent: {
    type: Number,
    default: 0,
    min: [0, 'Total spent cannot be negative']
  },
  totalTransactions: {
    type: Number,
    default: 0,
    min: [0, 'Total transactions cannot be negative']
  },
  lastPurchaseDate: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot be more than 500 characters']
  },
  dateOfBirth: {
    type: Date
  },
  preferredPaymentMethod: {
    type: String,
    enum: ['cash', 'card', 'check', 'mobile', null],
    default: null
  },
  tier: {
    type: String,
    enum: ['bronze', 'silver', 'gold', 'platinum'],
    default: 'bronze'
  }
}, {
  timestamps: true
});

// Create indexes for faster searches
CustomerSchema.index({ name: 'text' });
CustomerSchema.index({ phone: 1 });
CustomerSchema.index({ email: 1 });
CustomerSchema.index({ loyaltyPoints: -1 });
CustomerSchema.index({ totalSpent: -1 });
CustomerSchema.index({ isActive: 1 });

// Virtual for full address
CustomerSchema.virtual('fullAddress').get(function() {
  if (!this.address || !this.address.street) return null;
  
  const parts = [
    this.address.street,
    this.address.city,
    this.address.state,
    this.address.zipCode,
    this.address.country
  ].filter(Boolean);
  
  return parts.join(', ');
});

// Virtual for loyalty tier based on points
CustomerSchema.virtual('calculatedTier').get(function() {
  if (this.loyaltyPoints >= 1000) return 'platinum';
  if (this.loyaltyPoints >= 500) return 'gold';
  if (this.loyaltyPoints >= 200) return 'silver';
  return 'bronze';
});

// Virtual for average transaction value
CustomerSchema.virtual('averageTransactionValue').get(function() {
  if (this.totalTransactions === 0) return 0;
  return parseFloat((this.totalSpent / this.totalTransactions).toFixed(2));
});

// Virtual to check if customer is VIP
CustomerSchema.virtual('isVIP').get(function() {
  return this.tier === 'platinum' || this.loyaltyPoints >= 1000;
});

// Virtual to check if inactive (no purchase in 6 months)
CustomerSchema.virtual('isInactive').get(function() {
  if (!this.lastPurchaseDate) return true;
  
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  
  return this.lastPurchaseDate < sixMonthsAgo;
});

// Virtual for age (if date of birth provided)
CustomerSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
});

// Instance method to add loyalty points
CustomerSchema.methods.addLoyaltyPoints = async function(points) {
  if (points < 0) {
    throw new Error('Cannot add negative points');
  }
  
  this.loyaltyPoints += points;
  
  // Update tier based on new points
  this.tier = this.calculatedTier;
  
  await this.save();
  return this;
};

// Instance method to redeem loyalty points
CustomerSchema.methods.redeemLoyaltyPoints = async function(points) {
  if (points < 0) {
    throw new Error('Cannot redeem negative points');
  }
  
  if (this.loyaltyPoints < points) {
    throw new Error(`Insufficient loyalty points. Available: ${this.loyaltyPoints}`);
  }
  
  this.loyaltyPoints -= points;
  
  // Update tier based on new points
  this.tier = this.calculatedTier;
  
  await this.save();
  return this;
};

// Instance method to update purchase stats
CustomerSchema.methods.updatePurchaseStats = async function(amount) {
  this.totalSpent += amount;
  this.totalTransactions += 1;
  this.lastPurchaseDate = new Date();
  
  // Calculate loyalty points (1 point per R10 spent)
  const pointsEarned = Math.floor(amount / 10);
  this.loyaltyPoints += pointsEarned;
  
  // Update tier
  this.tier = this.calculatedTier;
  
  await this.save();
  return { customer: this, pointsEarned };
};

// Instance method to reverse purchase (for refunds/voids)
CustomerSchema.methods.reversePurchase = async function(amount, pointsToDeduct) {
  this.totalSpent = Math.max(0, this.totalSpent - amount);
  this.totalTransactions = Math.max(0, this.totalTransactions - 1);
  this.loyaltyPoints = Math.max(0, this.loyaltyPoints - pointsToDeduct);
  
  // Update tier
  this.tier = this.calculatedTier;
  
  await this.save();
  return this;
};

// Static method to find top customers by spending
CustomerSchema.statics.getTopCustomers = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ totalSpent: -1 })
    .limit(limit);
};

// Static method to find customers by loyalty tier
CustomerSchema.statics.getByTier = function(tier) {
  return this.find({ tier, isActive: true })
    .sort({ loyaltyPoints: -1 });
};

// Static method to find inactive customers
CustomerSchema.statics.getInactiveCustomers = function() {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  
  return this.find({
    $or: [
      { lastPurchaseDate: { $lt: sixMonthsAgo } },
      { lastPurchaseDate: null, createdAt: { $lt: sixMonthsAgo } }
    ],
    isActive: true
  }).sort({ lastPurchaseDate: 1 });
};

// Static method to get customer statistics
CustomerSchema.statics.getStatistics = async function() {
  const totalCustomers = await this.countDocuments({ isActive: true });
  
  const tierBreakdown = await this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$tier',
        count: { $sum: 1 }
      }
    }
  ]);
  
  const totalSpent = await this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: null,
        total: { $sum: '$totalSpent' },
        averageSpent: { $avg: '$totalSpent' }
      }
    }
  ]);
  
  const totalLoyaltyPoints = await this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: null,
        total: { $sum: '$loyaltyPoints' }
      }
    }
  ]);
  
  return {
    totalCustomers,
    tierBreakdown,
    totalSpent: totalSpent[0] || { total: 0, averageSpent: 0 },
    totalLoyaltyPoints: totalLoyaltyPoints[0]?.total || 0
  };
};

// Static method to find customers with birthdays this month
CustomerSchema.statics.getBirthdaysThisMonth = function() {
  const today = new Date();
  const currentMonth = today.getMonth();
  
  return this.find({
    dateOfBirth: {
      $exists: true,
      $ne: null
    },
    isActive: true,
    $expr: {
      $eq: [{ $month: '$dateOfBirth' }, currentMonth + 1]
    }
  }).sort({ dateOfBirth: 1 });
};

// Static method to search customers
CustomerSchema.statics.searchCustomers = function(searchTerm) {
  return this.find({
    $or: [
      { name: { $regex: searchTerm, $options: 'i' } },
      { phone: { $regex: searchTerm, $options: 'i' } },
      { email: { $regex: searchTerm, $options: 'i' } }
    ],
    isActive: true
  }).sort({ name: 1 });
};

// Pre-save hook to update tier
CustomerSchema.pre('save', function(next) {
  // Auto-calculate tier based on loyalty points
  if (this.isModified('loyaltyPoints')) {
    this.tier = this.calculatedTier;
  }
  next();
});

// Ensure virtuals are included when converting to JSON
CustomerSchema.set('toJSON', { virtuals: true });
CustomerSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Customer', CustomerSchema);