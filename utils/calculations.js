/**
 * Calculate item total with tax
 * @param {Number} price - Item price
 * @param {Number} quantity - Item quantity
 * @param {Boolean} taxable - Whether item is taxable
 * @param {Number} taxRate - Tax rate percentage (default 15%)
 * @returns {Object} - { subtotal, tax, total }
 */
exports.calculateItemTotal = (price, quantity, taxable = false, taxRate = 15) => {
  const subtotal = price * quantity;
  const tax = taxable ? (subtotal * taxRate) / 100 : 0;
  const total = subtotal + tax;
  
  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    tax: parseFloat(tax.toFixed(2)),
    total: parseFloat(total.toFixed(2))
  };
};

/**
 * Calculate transaction total with discount
 * @param {Array} items - Array of transaction items
 * @param {Number} discount - Discount amount or percentage
 * @param {String} discountType - 'amount' or 'percentage'
 * @returns {Object} - { subtotal, discount, tax, total }
 */
exports.calculateTransactionTotal = (items, discount = 0, discountType = 'amount') => {
  let subtotal = 0;
  let totalTax = 0;

  // Sum up all items
  items.forEach(item => {
    subtotal += item.subtotal;
    totalTax += item.tax;
  });

  // Calculate discount amount
  let discountAmount = 0;
  if (discount > 0) {
    if (discountType === 'percentage') {
      discountAmount = (subtotal * discount) / 100;
    } else {
      discountAmount = discount;
    }
  }

  // Ensure discount doesn't exceed subtotal
  discountAmount = Math.min(discountAmount, subtotal);

  // Calculate final total
  const finalSubtotal = subtotal - discountAmount;
  const total = finalSubtotal + totalTax;

  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    discount: parseFloat(discountAmount.toFixed(2)),
    tax: parseFloat(totalTax.toFixed(2)),
    total: parseFloat(Math.max(0, total).toFixed(2))
  };
};

/**
 * Calculate change to return to customer
 * @param {Number} amountPaid - Amount paid by customer
 * @param {Number} total - Total transaction amount
 * @returns {Number} - Change amount
 */
exports.calculateChange = (amountPaid, total) => {
  const change = amountPaid - total;
  return parseFloat(Math.max(0, change).toFixed(2));
};

/**
 * Calculate loyalty points earned (1 point per R10 spent)
 * @param {Number} total - Total transaction amount
 * @returns {Number} - Loyalty points earned
 */
exports.calculateLoyaltyPoints = (total) => {
  return Math.floor(total / 10);
};

/**
 * Calculate discount amount from percentage
 * @param {Number} amount - Base amount
 * @param {Number} percentage - Discount percentage
 * @returns {Number} - Discount amount
 */
exports.calculatePercentageDiscount = (amount, percentage) => {
  const discount = (amount * percentage) / 100;
  return parseFloat(discount.toFixed(2));
};

/**
 * Calculate tax amount
 * @param {Number} amount - Amount to calculate tax on
 * @param {Number} taxRate - Tax rate percentage
 * @returns {Number} - Tax amount
 */
exports.calculateTax = (amount, taxRate = 15) => {
  const tax = (amount * taxRate) / 100;
  return parseFloat(tax.toFixed(2));
};

/**
 * Calculate profit margin
 * @param {Number} price - Selling price
 * @param {Number} cost - Cost price
 * @returns {Number} - Profit margin percentage
 */
exports.calculateProfitMargin = (price, cost) => {
  if (cost === 0) return 0;
  const margin = ((price - cost) / cost) * 100;
  return parseFloat(margin.toFixed(2));
};

/**
 * Calculate profit amount
 * @param {Number} price - Selling price
 * @param {Number} cost - Cost price
 * @returns {Number} - Profit amount
 */
exports.calculateProfit = (price, cost) => {
  const profit = price - cost;
  return parseFloat(profit.toFixed(2));
};

/**
 * Calculate markup percentage
 * @param {Number} price - Selling price
 * @param {Number} cost - Cost price
 * @returns {Number} - Markup percentage
 */
exports.calculateMarkup = (price, cost) => {
  if (cost === 0) return 0;
  const markup = ((price - cost) / cost) * 100;
  return parseFloat(markup.toFixed(2));
};

/**
 * Calculate selling price from cost and markup
 * @param {Number} cost - Cost price
 * @param {Number} markup - Markup percentage
 * @returns {Number} - Selling price
 */
exports.calculateSellingPrice = (cost, markup) => {
  const price = cost * (1 + markup / 100);
  return parseFloat(price.toFixed(2));
};

/**
 * Calculate price before tax (reverse calculation)
 * @param {Number} priceWithTax - Price including tax
 * @param {Number} taxRate - Tax rate percentage
 * @returns {Object} - { priceBeforeTax, tax }
 */
exports.calculatePriceBeforeTax = (priceWithTax, taxRate = 15) => {
  const priceBeforeTax = priceWithTax / (1 + taxRate / 100);
  const tax = priceWithTax - priceBeforeTax;
  
  return {
    priceBeforeTax: parseFloat(priceBeforeTax.toFixed(2)),
    tax: parseFloat(tax.toFixed(2))
  };
};

/**
 * Calculate total inventory value
 * @param {Array} products - Array of products with price and stock
 * @param {String} type - 'cost' or 'retail'
 * @returns {Number} - Total inventory value
 */
exports.calculateInventoryValue = (products, type = 'cost') => {
  const total = products.reduce((sum, product) => {
    const value = type === 'cost' 
      ? product.cost * product.stock 
      : product.price * product.stock;
    return sum + value;
  }, 0);
  
  return parseFloat(total.toFixed(2));
};

/**
 * Calculate average transaction value
 * @param {Number} totalSales - Total sales amount
 * @param {Number} transactionCount - Number of transactions
 * @returns {Number} - Average transaction value
 */
exports.calculateAverageTransaction = (totalSales, transactionCount) => {
  if (transactionCount === 0) return 0;
  const average = totalSales / transactionCount;
  return parseFloat(average.toFixed(2));
};

/**
 * Calculate sales tax breakdown
 * @param {Array} items - Array of transaction items
 * @returns {Object} - { taxableAmount, nonTaxableAmount, totalTax }
 */
exports.calculateTaxBreakdown = (items) => {
  let taxableAmount = 0;
  let nonTaxableAmount = 0;
  let totalTax = 0;

  items.forEach(item => {
    const itemSubtotal = item.price * item.quantity;
    
    if (item.taxable) {
      taxableAmount += itemSubtotal;
      totalTax += item.tax || 0;
    } else {
      nonTaxableAmount += itemSubtotal;
    }
  });

  return {
    taxableAmount: parseFloat(taxableAmount.toFixed(2)),
    nonTaxableAmount: parseFloat(nonTaxableAmount.toFixed(2)),
    totalTax: parseFloat(totalTax.toFixed(2))
  };
};

/**
 * Calculate split payment
 * @param {Number} total - Total amount
 * @param {Number} firstPayment - First payment amount
 * @returns {Object} - { firstPayment, remainingAmount }
 */
exports.calculateSplitPayment = (total, firstPayment) => {
  const remaining = total - firstPayment;
  
  return {
    firstPayment: parseFloat(firstPayment.toFixed(2)),
    remainingAmount: parseFloat(Math.max(0, remaining).toFixed(2))
  };
};

/**
 * Round to nearest denomination (for cash transactions)
 * @param {Number} amount - Amount to round
 * @param {Number} denomination - Denomination to round to (e.g., 0.05 for 5 cents)
 * @returns {Number} - Rounded amount
 */
exports.roundToDenomination = (amount, denomination = 0.05) => {
  const rounded = Math.round(amount / denomination) * denomination;
  return parseFloat(rounded.toFixed(2));
};

/**
 * Calculate cash drawer expected amount
 * @param {Number} openingBalance - Opening cash amount
 * @param {Number} cashSales - Total cash sales
 * @param {Number} cashWithdrawals - Cash withdrawals/payouts
 * @returns {Number} - Expected cash in drawer
 */
exports.calculateExpectedCash = (openingBalance, cashSales, cashWithdrawals = 0) => {
  const expected = openingBalance + cashSales - cashWithdrawals;
  return parseFloat(expected.toFixed(2));
};

/**
 * Calculate cash variance
 * @param {Number} expectedAmount - Expected cash amount
 * @param {Number} actualAmount - Actual counted cash amount
 * @returns {Object} - { variance, isOver, isUnder }
 */
exports.calculateCashVariance = (expectedAmount, actualAmount) => {
  const variance = actualAmount - expectedAmount;
  
  return {
    variance: parseFloat(variance.toFixed(2)),
    isOver: variance > 0,
    isUnder: variance < 0,
    isBalanced: variance === 0
  };
};

/**
 * Calculate percentage of total
 * @param {Number} part - Part amount
 * @param {Number} total - Total amount
 * @returns {Number} - Percentage
 */
exports.calculatePercentage = (part, total) => {
  if (total === 0) return 0;
  const percentage = (part / total) * 100;
  return parseFloat(percentage.toFixed(2));
};

/**
 * Calculate compound discount (multiple discounts)
 * @param {Number} amount - Base amount
 * @param {Array} discounts - Array of discount percentages
 * @returns {Object} - { finalAmount, totalDiscount }
 */
exports.calculateCompoundDiscount = (amount, discounts = []) => {
  let currentAmount = amount;
  
  discounts.forEach(discount => {
    currentAmount = currentAmount * (1 - discount / 100);
  });
  
  const totalDiscount = amount - currentAmount;
  
  return {
    finalAmount: parseFloat(currentAmount.toFixed(2)),
    totalDiscount: parseFloat(totalDiscount.toFixed(2))
  };
};