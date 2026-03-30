const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');

/**
 * @desc    Get all providers with filters, search, and sorting
 * @route   GET /api/providers
 * @access  Public
 */
const getProviders = async (req, res, next) => {
  try {
    const {
      service,
      city,
      minRating,
      maxRate,
      minRate,
      verified,
      sortBy = 'rankScore',
      order = 'desc',
      page = 1,
      limit = 10,
      search,
    } = req.query;

    const filter = {};

    if (service) {
      const serviceDoc = await Service.findOne({
        name: { $regex: service, $options: 'i' },
      });
      if (serviceDoc) {
        filter.services = serviceDoc._id;
      } else {
        // If query parameters explicitly request a service that doesn't exist, return empty
        return ApiResponse.paginated(res, 'Providers retrieved', [], {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 0,
          pages: 0,
        });
      }
    }

    if (city) {
      filter['location.city'] = { $regex: city, $options: 'i' };
    }

    if (minRating) {
      filter.avgRating = { $gte: parseFloat(minRating) };
    }

    if (minRate || maxRate) {
      filter.hourlyRate = {};
      if (minRate) filter.hourlyRate.$gte = parseFloat(minRate);
      if (maxRate) filter.hourlyRate.$lte = parseFloat(maxRate);
    }

    if (verified === 'true') {
      filter.isVerified = true;
    }

    // Build sort object
    const validSortFields = ['rankScore', 'avgRating', 'hourlyRate', 'experience', 'totalReviews', 'createdAt', 'FinalScore'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'FinalScore';
    const sortModifier = order === 'asc' ? 1 : -1;

    // Fetch ALL matching providers first because dynamic score may change their order
    let providers = await Provider.find(filter)
      .populate('user', 'name email phone')
      .populate('services', 'name category icon');

    // Parse lat/lon if provided in query
    const userLat = req.query.lat ? parseFloat(req.query.lat) : null;
    const userLon = req.query.lon ? parseFloat(req.query.lon) : null;

    // Compute dynamic FinalScore for each provider
    const RankingService = require('../services/ranking.service');
    providers = providers.map((p) => {
      const pDoc = p.toObject();
      pDoc.FinalScore = RankingService.calculateDynamicRank(p, userLat, userLon);
      pDoc.registrationDate = p.createdAt ? p.createdAt.toISOString() : null;
      return pDoc;
    });

    // Custom Search override
    if (search) {
      providers = providers.filter(
        (p) => p.user && p.user.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Sort in memory
    providers.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      
      if (sortField === 'FinalScore') {
        valA = a.FinalScore;
        valB = b.FinalScore;
      }

      if (valA < valB) return -1 * sortModifier;
      if (valA > valB) return 1 * sortModifier;
      return 0;
    });

    // Pagination
    const total = providers.length;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    providers = providers.slice(skip, skip + parseInt(limit));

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
 * @desc    Get single provider by ID
 * @route   GET /api/providers/:id
 * @access  Public
 */
const getProvider = async (req, res, next) => {
  try {
    const provider = await Provider.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('services', 'name category icon description');

    if (!provider) {
      throw ApiError.notFound('Provider not found');
    }

    ApiResponse.success(res, 'Provider retrieved', { provider });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update provider profile
 * @route   PUT /api/providers/profile
 * @access  Private (Provider)
 */
const updateProfile = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) {
      throw ApiError.notFound('Provider profile not found');
    }

    const allowedUpdates = [
      'description',
      'experience',
      'hourlyRate',
      'availability',
      'location',
      'services',
    ];

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        provider[field] = req.body[field];
      }
    });

    await provider.save();

    const updatedProvider = await Provider.findById(provider._id)
      .populate('user', 'name email phone')
      .populate('services', 'name category icon');

    ApiResponse.success(res, 'Profile updated successfully', {
      provider: updatedProvider,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get provider dashboard data
 * @route   GET /api/providers/dashboard
 * @access  Private (Provider)
 */
const getDashboard = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id })
      .populate('services', 'name category icon');

    if (!provider) {
      throw ApiError.notFound('Provider profile not found');
    }

    // Get recent bookings
    const recentBookings = await Booking.find({ provider: provider._id })
      .populate('user', 'name email phone')
      .populate('service', 'name category')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get booking stats
    const pendingCount = await Booking.countDocuments({
      provider: provider._id,
      status: 'pending',
    });
    const activeCount = await Booking.countDocuments({
      provider: provider._id,
      status: { $in: ['accepted', 'in_progress'] },
    });

    // Calculate earnings (from completed bookings)
    const earningsAgg = await Booking.aggregate([
      {
        $match: {
          provider: provider._id,
          status: 'completed',
          totalCost: { $exists: true, $gt: 0 },
        },
      },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: '$totalCost' },
          count: { $sum: 1 },
        },
      },
    ]);

    const earnings = earningsAgg.length > 0 ? earningsAgg[0].totalEarnings : 0;

    ApiResponse.success(res, 'Dashboard data retrieved', {
      provider,
      stats: {
        pendingBookings: pendingCount,
        activeBookings: activeCount,
        completedBookings: provider.completedBookings,
        totalBookings: provider.totalBookings,
        avgRating: provider.avgRating,
        totalReviews: provider.totalReviews,
        rankScore: provider.rankScore,
        totalEarnings: earnings,
      },
      recentBookings,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all services
 * @route   GET /api/providers/services
 * @access  Public
 */
const getServices = async (req, res, next) => {
  try {
    const services = await Service.find({ isActive: true }).sort({ category: 1, name: 1 });
    ApiResponse.success(res, 'Services retrieved', { services });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProviders,
  getProvider,
  updateProfile,
  getDashboard,
  getServices,
};
