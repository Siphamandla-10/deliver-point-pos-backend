const express = require('express');
const {
  register,
  login,
  getMe,
  updateProfile,
  updatePassword
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const { registerValidator, loginValidator, updatePasswordValidator, validate } = require('../middleware/validators');

const router = express.Router();

router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/updatepassword', protect, updatePasswordValidator, validate, updatePassword);

module.exports = router;