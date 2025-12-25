const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a product name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  barcode: {
    type: String,
    unique: true,
    sparse: true, // Allows multiple null values
    trim: true
  },
  sku: {
    type: String,
    required: [true, 'Please add a SKU'],
    unique: true,
    trim: true,
    uppercase: true
  },
  category: {
    type: String,
    required: [true, 'Please add a category'],
    enum: {
      values: ['Beverages', 'Food', 'Snacks', 'Dairy', 'Bakery', 'Household', 'Other'],
      message: '{VALUE} is not a valid category'
    }
  },
  price: {
    type: Number,
    required: [true, 'Please add a price'],
    min: [0, 'Price cannot be negative']
  },
  cost: {
    type: Number,
    required: [true, 'Please add a cost'],
    min: [0, 'Cost cannot be negative']
  },
  stock: {
    type: Number,
    required: [true, 'Please add stock quantity'],
    min: [0, 'Stock cannot be negative'],
    default: 0
  },
  lowStockThreshold: {
    type: Number,
    default: 10,
    min: [0, 'Low stock threshold cannot be negative']
  },
  taxable: {
    type: Boolean,
    default: true
  },
  taxRate: {
    type: Number,
    default: 15,
    min: [0, 'Tax rate cannot be negative'],
    max: [100, 'Tax rate cannot exceed 100']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  imageUrl: {
    type: String,
    default: null
  },
  unit: {
    type: String,
    enum: ['piece', 'kg', 'g', 'l', 'ml', 'pack', 'box'],
    default: 'piece'
  },
  supplier: {
    type: String,
    trim: true
  },
  supplierCode: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Create indexes for faster searches
ProductSchema.index({ name: 'text', description: 'text' });
ProductSchema.index({ barcode: 1 });
ProductSchema.index({ sku: 1 });
ProductSchema.index({ category: 1 });
ProductSchema.index({ isActive: 1 });
ProductSchema.index({ stock: 1 });

// Virtual for profit margin
ProductSchema.virtual('profitMargin').get(function() {
  if (this.cost === 0) return 0;
  return ((this.price - this.cost) / this.cost * 100).toFixed(2);
});

// Virtual for profit amount
ProductSchema.virtual('profitAmount').get(function() {
  return (this.price - this.cost).toFixed(2);
});

// Virtual for stock value (at cost)
ProductSchema.virtual('stockValue').get(function() {
  return (this.cost * this.stock).toFixed(2);
});

// Virtual for retail value
ProductSchema.virtual('retailValue').get(function() {
  return (this.price * this.stock).toFixed(2);
});

// Virtual to check if low stock
ProductSchema.virtual('isLowStock').get(function() {
  return this.stock <= this.lowStockThreshold;
});

// Virtual to check if out of stock
ProductSchema.virtual('isOutOfStock').get(function() {
  return this.stock === 0;
});

// Method to update stock
ProductSchema.methods.updateStock = async function(quantity, operation = 'subtract') {
  if (operation === 'add') {
    this.stock += quantity;
  } else if (operation === 'subtract') {
    if (this.stock < quantity) {
      throw new Error(`Insufficient stock. Available: ${this.stock}`);
    }
    this.stock -= quantity;
  } else if (operation === 'set') {
    this.stock = quantity;
  }
  
  await this.save();
  return this;
};

// Method to check stock availability
ProductSchema.methods.hasStock = function(quantity) {
  return this.stock >= quantity;
};

// Static method to find low stock products
ProductSchema.statics.findLowStock = function() {
  return this.find({
    $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    isActive: true
  }).sort({ stock: 1 });
};

// Static method to find out of stock products
ProductSchema.statics.findOutOfStock = function() {
  return this.find({
    stock: 0,
    isActive: true
  }).sort({ name: 1 });
};

// Static method to get total inventory value
ProductSchema.statics.getTotalInventoryValue = async function() {
  const result = await this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: null,
        totalCostValue: { $sum: { $multiply: ['$cost', '$stock'] } },
        totalRetailValue: { $sum: { $multiply: ['$price', '$stock'] } }
      }
    }
  ]);
  
  return result[0] || { totalCostValue: 0, totalRetailValue: 0 };
};

// Static method to get products by category
ProductSchema.statics.getByCategory = function(category) {
  return this.find({
    category,
    isActive: true
  }).sort({ name: 1 });
};

// Pre-save hook to uppercase SKU
ProductSchema.pre('save', function(next) {
  if (this.sku) {
    this.sku = this.sku.toUpperCase();
  }
  next();
});

// Ensure virtuals are included when converting to JSON
ProductSchema.set('toJSON', { virtuals: true });
ProductSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', ProductSchema);