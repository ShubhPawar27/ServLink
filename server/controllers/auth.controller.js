const User = require('../models/User');
const Provider = require('../models/Provider');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, address, services } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw ApiError.conflict('An account with this email already exists.');
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user',
      phone,
      address,
    });

    // If registering as provider, create provider profile
    if (user.role === 'provider') {
      await Provider.create({
        user: user._id,
        services: services || [],
        location: {
          city: address?.city || '',
          state: address?.state || '',
        },
      });
    }

    // Generate token
    const token = user.generateAuthToken();

    ApiResponse.created(res, 'Registration successful', {
      user: user.toJSON(),
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and include password field
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password.');
    }

    // Check if account is active
    if (!user.isActive) {
      throw ApiError.forbidden('Your account has been deactivated. Contact admin.');
    }

    // Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email or password.');
    }

    // Generate token
    const token = user.generateAuthToken();

    ApiResponse.success(res, 'Login successful', {
      user: user.toJSON(),
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    let providerProfile = null;
    if (user.role === 'provider') {
      providerProfile = await Provider.findOne({ user: user._id }).populate('services');
    }

    ApiResponse.success(res, 'User profile retrieved', {
      user: user.toJSON(),
      providerProfile,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe };
