const User = require('../models/User');
const Provider = require('../models/Provider');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Service = require('../models/Service');
const TrackingSession = require('../models/TrackingSession');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');

/**
 * @desc    Get platform statistics
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
const createService = async (req, res, next) => {
  try {
    const { name, category, description, icon } = req.body;
    
    const existingService = await Service.findOne({ name: { $regex: new RegExp('^' + name + '$', 'i') } });
    if (existingService) {
      throw ApiError.badRequest('Service with this name already exists');
    }

    const service = await Service.create({
      name,
      category,
      description,
      icon,
      isActive: true
    });

    ApiResponse.created(res, 'Service created successfully', { service });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get platform statistics
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
const getStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalProviders,
      totalBookings,
      totalReviews,
      activeProviders,
      verifiedProviders,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Provider.countDocuments(),
      Booking.countDocuments(),
      Review.countDocuments(),
      User.countDocuments({ role: 'provider', isActive: true }),
      Provider.countDocuments({ isVerified: true }),
    ]);

    // Bookings by status
    const bookingsByStatus = await Booking.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const statusCounts = {};
    bookingsByStatus.forEach((item) => {
      statusCounts[item._id] = item.count;
    });

    // Revenue
    const revenueAgg = await Booking.aggregate([
      { $match: { status: 'completed', totalCost: { $exists: true, $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$totalCost' } } },
    ]);
    const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].total : 0;

    // Recent bookings (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentBookingsCount = await Booking.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
    });

    ApiResponse.success(res, 'Platform statistics retrieved', {
      stats: {
        totalUsers,
        totalProviders,
        activeProviders,
        verifiedProviders,
        totalBookings,
        totalReviews,
        totalRevenue,
        recentBookingsCount,
        bookingsByStatus: statusCounts,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all users
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
const getUsers = async (req, res, next) => {
  try {
    const { role, status, page = 1, limit = 20, search } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await User.countDocuments(filter);

    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    ApiResponse.paginated(res, 'Users retrieved', users, {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all providers
 * @route   GET /api/admin/providers
 * @access  Private (Admin)
 */
const getProviders = async (req, res, next) => {
  try {
    const { verified, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (verified === 'true') filter.isVerified = true;
    if (verified === 'false') filter.isVerified = false;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Provider.countDocuments(filter);

    const providers = await Provider.find(filter)
      .populate('user', 'name email phone isActive')
      .populate('services', 'name category')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    ApiResponse.paginated(res, 'Providers retrieved', providers, {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify or unverify a provider
 * @route   PATCH /api/admin/providers/:id/verify
 * @access  Private (Admin)
 */
const verifyProvider = async (req, res, next) => {
  try {
    const provider = await Provider.findById(req.params.id)
      .populate('user', 'name email');

    if (!provider) {
      throw ApiError.notFound('Provider not found');
    }

    provider.isVerified = !provider.isVerified;
    await provider.save();

    ApiResponse.success(
      res,
      `Provider ${provider.isVerified ? 'verified' : 'unverified'} successfully`,
      { provider }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Activate/deactivate a user
 * @route   PATCH /api/admin/users/:id/status
 * @access  Private (Admin)
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      throw ApiError.notFound('User not found');
    }

    if (user.role === 'admin') {
      throw ApiError.forbidden('Cannot modify admin accounts');
    }

    user.isActive = !user.isActive;
    await user.save();

    ApiResponse.success(
      res,
      `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      { user }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bookings
 * @route   GET /api/admin/bookings
 * @access  Private (Admin)
 */
const getBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Booking.countDocuments(filter);

    const bookings = await Booking.find(filter)
      .populate('user', 'name email')
      .populate('service', 'name category')
      .populate({
        path: 'provider',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    ApiResponse.paginated(res, 'Bookings retrieved', bookings, {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all active tracking sessions globally
 * @route   GET /api/admin/tracking/active
 * @access  Private (Admin)
 */
const getActiveTrackingSessions = async (req, res, next) => {
  try {
    const activeSessions = await TrackingSession.find({ endedAt: { $exists: false } })
      .populate({
         path: 'providerId',
         populate: { path: 'user' }
      });
      
    const data = activeSessions.map(session => {
       const latest = session.waypoints[session.waypoints.length - 1];
       return {
         bookingId: session.bookingId,
         providerName: session.providerId?.user?.name || 'Provider',
         lat: latest?.lat || 0,
         lng: latest?.lng || 0,
         heading: latest?.heading || 0,
         speed: latest?.speed || 0,
         timestamp: latest?.timestamp || session.startedAt,
       };
    });

    ApiResponse.success(res, 'Active sessions retrieved', data);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats,
  getUsers,
  getProviders,
  verifyProvider,
  toggleUserStatus,
  getBookings,
  getActiveTrackingSessions,
  createService,
};
