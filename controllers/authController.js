const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return sendError(res, 'User already exists with this email', 400);
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'cashier',
      phone
    });

    // Create token
    const token = user.getSignedJwtToken();

    sendSuccess(res, {
      token,
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone
    }, 'User registered successfully', 201);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return sendError(res, 'Invalid credentials', 401);
    }

    // Check if user is active
    if (!user.isActive) {
      return sendError(res, 'User account is inactive', 403);
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    
    if (!isMatch) {
      return sendError(res, 'Invalid credentials', 401);
    }

    // Update last login
    user.lastLogin = Date.now();
    await user.save({ validateBeforeSave: false });

    // Create token
    const token = user.getSignedJwtToken();

    sendSuccess(res, {
      token,
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone
    }, 'Login successful');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    sendSuccess(res, user);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const fieldsToUpdate = {
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone
    };

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
      new: true,
      runValidators: true
    });

    const token = user.getSignedJwtToken();

    sendSuccess(res, {
      token,
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone
    }, 'Profile updated successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Update password
// @route   PUT /api/auth/updatepassword
// @access  Private
exports.updatePassword = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('+password');

    // Check current password
    if (!(await user.matchPassword(req.body.currentPassword))) {
      return sendError(res, 'Current password is incorrect', 401);
    }

    user.password = req.body.newPassword;
    await user.save();

    const token = user.getSignedJwtToken();

    sendSuccess(res, { token }, 'Password updated successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get all users (Admin only)
// @route   GET /api/auth/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    sendSuccess(res, users);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Get single user (Admin only)
// @route   GET /api/auth/users/:id
// @access  Private/Admin
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    sendSuccess(res, user);
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Update user (Admin only)
// @route   PUT /api/auth/users/:id
// @access  Private/Admin
exports.updateUser = async (req, res) => {
  try {
    const fieldsToUpdate = {
      name: req.body.name,
      email: req.body.email,
      role: req.body.role,
      phone: req.body.phone,
      isActive: req.body.isActive
    };

    const user = await User.findByIdAndUpdate(req.params.id, fieldsToUpdate, {
      new: true,
      runValidators: true
    }).select('-password');

    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    sendSuccess(res, user, 'User updated successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};

// @desc    Delete user (Admin only)
// @route   DELETE /api/auth/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    // Prevent deleting yourself
    if (user._id.toString() === req.user.id) {
      return sendError(res, 'You cannot delete your own account', 400);
    }

    await user.deleteOne();
    sendSuccess(res, {}, 'User deleted successfully');
  } catch (error) {
    sendError(res, error.message, 500);
  }
};