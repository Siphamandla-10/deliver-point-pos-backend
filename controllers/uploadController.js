const { sendSuccess, sendError } = require('../utils/response');
const { deleteImage, getPublicIdFromUrl } = require('../config/cloudinary');

// @desc    Upload product image
// @route   POST /api/upload/product
// @access  Private (Admin/Manager)
exports.uploadProductImage = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 'Please upload an image', 400);
    }

    // req.file.path contains the Cloudinary URL
    sendSuccess(res, {
      imageUrl: req.file.path,
      publicId: req.file.filename
    }, 'Image uploaded successfully', 201);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Delete product image
// @route   DELETE /api/upload/product/:publicId
// @access  Private (Admin/Manager)
exports.deleteProductImage = async (req, res) => {
  try {
    const { publicId } = req.params;

    const result = await deleteImage(publicId);

    if (result.result === 'ok') {
      sendSuccess(res, {}, 'Image deleted successfully');
    } else {
      sendError(res, 'Failed to delete image', 400);
    }
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Upload multiple product images
// @route   POST /api/upload/products/bulk
// @access  Private (Admin/Manager)
exports.uploadMultipleImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return sendError(res, 'Please upload at least one image', 400);
    }

    const uploadedImages = req.files.map(file => ({
      imageUrl: file.path,
      publicId: file.filename
    }));

    sendSuccess(res, uploadedImages, 'Images uploaded successfully', 201);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};