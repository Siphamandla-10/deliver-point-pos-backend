const express = require('express');
const {
  uploadProductImage,
  deleteProductImage,
  uploadMultipleImages
} = require('../controllers/uploadController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

const router = express.Router();

// Single image upload
router.post(
  '/product',
  protect,
  authorize('admin', 'manager'),
  upload.single('image'),
  uploadProductImage
);

// Multiple images upload
router.post(
  '/products/bulk',
  protect,
  authorize('admin', 'manager'),
  upload.array('images', 10), // Max 10 images
  uploadMultipleImages
);

// Delete image
router.delete(
  '/product/:publicId',
  protect,
  authorize('admin', 'manager'),
  deleteProductImage
);

module.exports = router;