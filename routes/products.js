const express = require('express');
const {
  getProducts,
  getProduct,
  getProductByBarcode,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock,
  getLowStock,
  getProductsByCategory,
  getCategories,
  bulkUpdateProducts,
  getProductStats
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const { productValidator, updateStockValidator, validate, mongoIdValidator } = require('../middleware/validators');

const router = express.Router();

router.get('/', protect, getProducts);
router.get('/low-stock', protect, getLowStock);
router.get('/categories/list', protect, getCategories);
router.get('/stats', protect, authorize('admin', 'manager'), getProductStats);
router.get('/barcode/:barcode', protect, getProductByBarcode);
router.get('/category/:category', protect, getProductsByCategory);
router.get('/:id', protect, mongoIdValidator, validate, getProduct);

router.post('/', protect, authorize('admin', 'manager'), productValidator, validate, createProduct);
router.put('/:id', protect, authorize('admin', 'manager'), mongoIdValidator, validate, updateProduct);
router.patch('/:id/stock', protect, authorize('admin', 'manager'), mongoIdValidator, updateStockValidator, validate, updateStock);
router.patch('/bulk-update', protect, authorize('admin'), bulkUpdateProducts);
router.delete('/:id', protect, authorize('admin'), mongoIdValidator, validate, deleteProduct);

module.exports = router;