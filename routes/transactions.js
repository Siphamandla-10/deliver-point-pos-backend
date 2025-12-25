const express = require('express');
const {
  getTransactions,
  getTransaction,
  createTransaction,
  refundTransaction,
  voidTransaction,
  getSalesReport,
  getTransactionByNumber,
  getCashierTransactions,
  getTopProducts,
  getTransactionStats
} = require('../controllers/transactionController');
const { protect, authorize } = require('../middleware/auth');
const { transactionValidator, refundValidator, validate, mongoIdValidator, dateRangeValidator } = require('../middleware/validators');

const router = express.Router();

router.get('/', protect, dateRangeValidator, validate, getTransactions);
router.get('/stats', protect, getTransactionStats);
router.get('/reports/sales', protect, dateRangeValidator, validate, getSalesReport);
router.get('/reports/top-products', protect, dateRangeValidator, validate, getTopProducts);
router.get('/number/:transactionNumber', protect, getTransactionByNumber);
router.get('/cashier/:cashierId', protect, mongoIdValidator, dateRangeValidator, validate, getCashierTransactions);
router.get('/:id', protect, mongoIdValidator, validate, getTransaction);

router.post('/', protect, transactionValidator, validate, createTransaction);
router.put('/:id/refund', protect, authorize('admin', 'manager'), mongoIdValidator, refundValidator, validate, refundTransaction);
router.put('/:id/void', protect, authorize('admin'), mongoIdValidator, validate, voidTransaction);

module.exports = router;