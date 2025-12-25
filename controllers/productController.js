const Product = require('../models/Product');
const { sendSuccess, sendError } = require('../utils/response');
const { deleteImage, getPublicIdFromUrl } = require('../config/cloudinary');

// @desc    Get all products
// @route   GET /api/products
// @access  Private
exports.getProducts = async (req, res) => {
  try {
    const { search, category, isActive, lowStock, minPrice, maxPrice } = req.query;
    
    let query = {};

    // Search by name, barcode or SKU
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by category
    if (category) {
      query.category = category;
    }

    // Filter by active status
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) {
        query.price.$gte = parseFloat(minPrice);
      }
      if (maxPrice) {
        query.price.$lte = parseFloat(maxPrice);
      }
    }

    let products = await Product.find(query).sort({ name: 1 });

    // Filter low stock products
    if (lowStock === 'true') {
      products = products.filter(p => p.stock <= p.lowStockThreshold);
    }

    sendSuccess(res, products);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Private
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return sendError(res, 'Product not found', 404);
    }

    sendSuccess(res, product);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get product by barcode
// @route   GET /api/products/barcode/:barcode
// @access  Private
exports.getProductByBarcode = async (req, res) => {
  try {
    const product = await Product.findOne({ 
      barcode: req.params.barcode, 
      isActive: true 
    });

    if (!product) {
      return sendError(res, 'Product not found', 404);
    }

    sendSuccess(res, product);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private (Admin/Manager)
exports.createProduct = async (req, res) => {
  try {
    // Check if SKU already exists
    const skuExists = await Product.findOne({ sku: req.body.sku });
    if (skuExists) {
      return sendError(res, 'Product with this SKU already exists', 400);
    }

    // Check if barcode already exists (if provided)
    if (req.body.barcode) {
      const barcodeExists = await Product.findOne({ barcode: req.body.barcode });
      if (barcodeExists) {
        return sendError(res, 'Product with this barcode already exists', 400);
      }
    }

    const product = await Product.create(req.body);
    sendSuccess(res, product, 'Product created successfully', 201);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Admin/Manager)
exports.updateProduct = async (req, res) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return sendError(res, 'Product not found', 404);
    }

    // Check if updating SKU and new SKU already exists
    if (req.body.sku && req.body.sku !== product.sku) {
      const skuExists = await Product.findOne({ sku: req.body.sku });
      if (skuExists) {
        return sendError(res, 'Product with this SKU already exists', 400);
      }
    }

    // Check if updating barcode and new barcode already exists
    if (req.body.barcode && req.body.barcode !== product.barcode) {
      const barcodeExists = await Product.findOne({ barcode: req.body.barcode });
      if (barcodeExists) {
        return sendError(res, 'Product with this barcode already exists', 400);
      }
    }

    // If updating image and old image exists, delete old image from Cloudinary
    if (req.body.imageUrl && product.imageUrl && req.body.imageUrl !== product.imageUrl) {
      const publicId = getPublicIdFromUrl(product.imageUrl);
      if (publicId) {
        try {
          await deleteImage(publicId);
        } catch (err) {
          console.error('Error deleting old image:', err);
          // Continue even if delete fails
        }
      }
    }

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    sendSuccess(res, product, 'Product updated successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Admin)
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return sendError(res, 'Product not found', 404);
    }

    // Delete image from Cloudinary if exists
    if (product.imageUrl) {
      const publicId = getPublicIdFromUrl(product.imageUrl);
      if (publicId) {
        try {
          await deleteImage(publicId);
        } catch (err) {
          console.error('Error deleting image:', err);
          // Continue even if delete fails
        }
      }
    }

    await product.deleteOne();
    sendSuccess(res, {}, 'Product deleted successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Update product stock
// @route   PATCH /api/products/:id/stock
// @access  Private (Admin/Manager)
exports.updateStock = async (req, res) => {
  try {
    const { quantity, operation } = req.body; // operation: 'add' or 'subtract' or 'set'

    if (!quantity || quantity < 0) {
      return sendError(res, 'Please provide a valid quantity', 400);
    }

    if (!operation || !['add', 'subtract', 'set'].includes(operation)) {
      return sendError(res, 'Please provide a valid operation (add, subtract, or set)', 400);
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return sendError(res, 'Product not found', 404);
    }

    if (operation === 'add') {
      product.stock += quantity;
    } else if (operation === 'subtract') {
      if (product.stock < quantity) {
        return sendError(res, 'Insufficient stock', 400);
      }
      product.stock -= quantity;
    } else if (operation === 'set') {
      product.stock = quantity;
    }

    await product.save();

    sendSuccess(res, product, 'Stock updated successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get low stock products
// @route   GET /api/products/low-stock
// @access  Private
exports.getLowStock = async (req, res) => {
  try {
    const products = await Product.find({
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
      isActive: true
    }).sort({ stock: 1 });

    sendSuccess(res, products);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get products by category
// @route   GET /api/products/category/:category
// @access  Private
exports.getProductsByCategory = async (req, res) => {
  try {
    const products = await Product.find({ 
      category: req.params.category,
      isActive: true 
    }).sort({ name: 1 });

    sendSuccess(res, products);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get product categories
// @route   GET /api/products/categories/list
// @access  Private
exports.getCategories = async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    sendSuccess(res, categories);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Bulk update products
// @route   PATCH /api/products/bulk-update
// @access  Private (Admin)
exports.bulkUpdateProducts = async (req, res) => {
  try {
    const { productIds, updates } = req.body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return sendError(res, 'Please provide product IDs', 400);
    }

    if (!updates || Object.keys(updates).length === 0) {
      return sendError(res, 'Please provide updates', 400);
    }

    const result = await Product.updateMany(
      { _id: { $in: productIds } },
      { $set: updates }
    );

    sendSuccess(res, {
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount
    }, 'Products updated successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get product statistics
// @route   GET /api/products/stats
// @access  Private
exports.getProductStats = async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments({ isActive: true });
    const lowStockCount = await Product.countDocuments({
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
      isActive: true
    });
    const outOfStockCount = await Product.countDocuments({ stock: 0, isActive: true });
    
    const categoryStats = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalValue: { $sum: { $multiply: ['$price', '$stock'] } }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const totalInventoryValue = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          total: { $sum: { $multiply: ['$cost', '$stock'] } }
        }
      }
    ]);

    sendSuccess(res, {
      totalProducts,
      lowStockCount,
      outOfStockCount,
      categoryStats,
      totalInventoryValue: totalInventoryValue[0]?.total || 0
    });
  } catch (error) {
    sendError(res, error.message, 500);
  }
};