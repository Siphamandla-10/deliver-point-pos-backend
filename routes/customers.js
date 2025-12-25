const express = require('express');
const {
  getCustomers,
  getCustomer,
  getCustomerByPhone,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  addLoyaltyPoints,
  redeemLoyaltyPoints,
  getTopCustomers
} = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/auth');
const { customerValidator, loyaltyPointsValidator, validate, mongoIdValidator } = require('../middleware/validators');

const router = express.Router();

router.get('/', protect, getCustomers);
router.get('/top', protect, getTopCustomers);
router.get('/phone/:phone', protect, getCustomerByPhone);
router.get('/:id', protect, mongoIdValidator, validate, getCustomer);

router.post('/', protect, customerValidator, validate, createCustomer);
router.put('/:id', protect, mongoIdValidator, validate, updateCustomer);
router.patch('/:id/loyalty', protect, mongoIdValidator, loyaltyPointsValidator, validate, addLoyaltyPoints);
router.patch('/:id/redeem', protect, mongoIdValidator, loyaltyPointsValidator, validate, redeemLoyaltyPoints);
router.delete('/:id', protect, authorize('admin'), mongoIdValidator, validate, deleteCustomer);

module.exports = router;