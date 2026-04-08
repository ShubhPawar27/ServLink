const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Notification = require('../models/Notification');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');
const { BOOKING_STATUS, BOOKING_STATUS_TRANSITIONS } = require('../utils/constants');
const RankingService = require('../services/ranking.service');
const { emitToUser } = require('../services/socket.service');

/**
 * @desc    Create a new booking
 * @route   POST /api/bookings
 * @access  Private (User)
 */
const createBooking = async (req, res, next) => {
  try {
    const { provider: providerId, service: serviceId, scheduledDate, scheduledTime, description, estimatedHours, basePrice } = req.body;
    
    if (!estimatedHours || basePrice === undefined) {
      throw ApiError.badRequest('estimatedHours and basePrice must be provided');
    }

    // Verify provider exists
    const provider = await Provider.findById(providerId).populate('user', '_id');
    if (!provider) {
      throw ApiError.notFound('Provider not found');
    }

    // Prevent booking yourself
    if (provider.user._id.toString() === req.user._id.toString()) {
      throw ApiError.badRequest('You cannot book your own service');
    }

    // Verify service exists and provider offers it
    const service = await Service.findById(serviceId);
    if (!service) {
      throw ApiError.notFound('Service not found');
    }

    if (!provider.services.includes(serviceId)) {
      throw ApiError.badRequest('This provider does not offer the selected service');
    }

    // Check for date validity
    const bookingDate = new Date(scheduledDate);
    if (bookingDate < new Date()) {
      throw ApiError.badRequest('Cannot book for a past date');
    }

    // Validate provider availability day
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const bookingDay = daysOfWeek[bookingDate.getDay()];
    if (provider.availability && Array.isArray(provider.availability.days) && !provider.availability.days.includes(bookingDay)) {
      throw ApiError.badRequest(`Provider is not available on ${bookingDay}s`);
    }

    // Validate provider availability time
    if (provider.availability && provider.availability.startTime && provider.availability.endTime) {
      const [startHour, startMin] = provider.availability.startTime.split(':').map(Number);
      const [endHour, endMin] = provider.availability.endTime.split(':').map(Number);
      const [bookHour, bookMin] = scheduledTime.split(':').map(Number);
      
      const startMins = startHour * 60 + startMin;
      const endMins = endHour * 60 + endMin;
      const bookMins = bookHour * 60 + bookMin;

      if (bookMins < startMins || bookMins > endMins) {
        throw ApiError.badRequest(`Time slot ${scheduledTime} is outside provider's working hours (${provider.availability.startTime} - ${provider.availability.endTime})`);
      }
    }

    // Check for provider double booking at the exact same time
    const providerConflict = await Booking.findOne({
      provider: providerId,
      scheduledDate: bookingDate,
      scheduledTime: scheduledTime,
      status: { $in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.IN_PROGRESS] },
    });

    if (providerConflict) {
      throw ApiError.conflict('The provider is already booked for this specific time slot');
    }

    // Check for duplicate pending/active booking by same user
    const existingBooking = await Booking.findOne({
      user: req.user._id,
      provider: providerId,
      status: { $in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.IN_PROGRESS] },
    });

    if (existingBooking) {
      throw ApiError.conflict('You already have an active booking with this provider');
    }

    // Calculate expecting base price server-side
    const expectedBasePrice = provider.hourlyRate * estimatedHours;
    
    // Allow up to a 1% floating point difference
    const tolerance = expectedBasePrice * 0.01 + 0.01;
    if (Math.abs(expectedBasePrice - basePrice) > tolerance) {
      throw ApiError.badRequest(`Provided base price (${basePrice}) does not match server calculation (${expectedBasePrice}) within tolerance limits.`);
    }

    // Determine Surge Data
    const surgeMultiplier = req.surgeData ? req.surgeData.multiplier : 1.0;
    const finalPrice = Math.round(expectedBasePrice * surgeMultiplier * 100) / 100;

    const booking = await Booking.create({
      user: req.user._id,
      provider: providerId,
      service: serviceId,
      scheduledDate: bookingDate,
      scheduledTime,
      description,
      estimatedHours,
      basePrice: expectedBasePrice,
      finalPrice,
      surgeMultiplier,
      surgeSnapshot: req.surgeData ? {
        reason: req.surgeData.reason,
        multiplierAtBooking: req.surgeData.multiplier,
        calculatedAt: req.surgeData.calculatedAt
      } : {
        reason: 'Standard Rules',
        multiplierAtBooking: 1.0,
        calculatedAt: new Date()
      }
    });

    // Update provider stats
    provider.totalBookings += 1;
    await provider.save();

    // Populate for response
    const populatedBooking = await Booking.findById(booking._id)
      .populate('user', 'name email phone')
      .populate('service', 'name category')
      .populate({
        path: 'provider',
        populate: { path: 'user', select: 'name email' },
      });

    // Emit real-time notification to provider
    if (req.app.get('io')) {
      emitToUser(req.app.get('io'), provider.user._id.toString(), 'booking:new', {
        message: `New booking request from ${req.user.name}`,
        booking: populatedBooking,
      });

      await Notification.create({
        user: provider.user._id,
        title: 'New Booking Request',
        message: `You have a new booking request from ${req.user.name} for ${service.name}`,
        type: 'booking'
      });
    }

    ApiResponse.created(res, 'Booking created successfully', { booking: populatedBooking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's bookings or provider's bookings
 * @route   GET /api/bookings
 * @access  Private
 */
const getBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (req.user.role === 'provider') {
      const provider = await Provider.findOne({ user: req.user._id });
      if (!provider) {
        throw ApiError.notFound('Provider profile not found');
      }
      filter.provider = provider._id;
    } else {
      filter.user = req.user._id;
    }

    if (status) {
      filter.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Booking.countDocuments(filter);

    const bookings = await Booking.find(filter)
      .populate('user', 'name email phone')
      .populate('service', 'name category icon')
      .populate({
        path: 'provider',
        populate: { path: 'user', select: 'name email phone' },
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
 * @desc    Get single booking
 * @route   GET /api/bookings/:id
 * @access  Private
 */
const getBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('service', 'name category icon description')
      .populate({
        path: 'provider',
        populate: { path: 'user', select: 'name email phone' },
      });

    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    // Authorization check
    const isUser = booking.user._id.toString() === req.user._id.toString();
    const provider = await Provider.findOne({ user: req.user._id });
    const isProvider = provider && booking.provider._id.toString() === provider._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isUser && !isProvider && !isAdmin) {
      throw ApiError.forbidden('You are not authorized to view this booking');
    }

    ApiResponse.success(res, 'Booking retrieved', { booking });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper: Validate and transition booking status
 */
const transitionBookingStatus = async (req, res, next, targetStatus, additionalUpdates = {}) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email')
      .populate({
        path: 'provider',
        populate: { path: 'user', select: 'name email _id' },
      });

    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    // Check valid transition
    const allowedTransitions = BOOKING_STATUS_TRANSITIONS[booking.status];
    if (!allowedTransitions || !allowedTransitions.includes(targetStatus)) {
      throw ApiError.badRequest(
        `Cannot transition from '${booking.status}' to '${targetStatus}'`
      );
    }

    // Authorization: only provider can accept/start/complete
    if (['accepted', 'in_progress', 'completed'].includes(targetStatus)) {
      const provider = await Provider.findOne({ user: req.user._id });
      if (!provider || booking.provider._id.toString() !== provider._id.toString()) {
        throw ApiError.forbidden('Only the assigned provider can perform this action');
      }
    }

    // Apply updates
    booking.status = targetStatus;
    Object.assign(booking, additionalUpdates);

    await booking.save();

    // Reload with populations
    const updatedBooking = await Booking.findById(booking._id)
      .populate('user', 'name email phone')
      .populate('service', 'name category')
      .populate({
        path: 'provider',
        populate: { path: 'user', select: 'name email phone' },
      });

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify the user
      emitToUser(io, booking.user._id.toString(), 'booking:statusChanged', {
        message: `Booking status updated to ${targetStatus}`,
        booking: updatedBooking,
      });
      await Notification.create({
        user: booking.user._id,
        title: 'Booking Update',
        message: `Your booking status was updated to ${targetStatus}`,
        type: 'booking'
      });

      // Notify the provider's user account
      if (booking.provider && booking.provider.user) {
        emitToUser(io, booking.provider.user._id.toString(), 'booking:statusChanged', {
          message: `Booking status updated to ${targetStatus}`,
          booking: updatedBooking,
        });
        await Notification.create({
          user: booking.provider.user._id,
          title: 'Booking Update',
          message: `Booking for ${booking.user.name} was updated to ${targetStatus}`,
          type: 'booking'
        });
      }
    }

    return updatedBooking;
  } catch (error) {
    throw error;
  }
};

/**
 * @desc    Accept a booking
 * @route   PATCH /api/bookings/:id/accept
 * @access  Private (Provider)
 */
const acceptBooking = async (req, res, next) => {
  try {
    const { estimatedHours } = req.body;

    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) {
      throw ApiError.notFound('Provider profile not found');
    }

    const totalCost = estimatedHours * provider.hourlyRate;

    const booking = await transitionBookingStatus(req, res, next, BOOKING_STATUS.ACCEPTED, {
      estimatedHours,
      totalCost,
    });

    // Calculate response time in minutes
    const acceptedAt = Date.now();
    const createdAt = new Date(booking.createdAt).getTime();
    const responseTimeMins = (acceptedAt - createdAt) / (1000 * 60);

    // Update provider accepted count and response speed using hybrid model
    provider.acceptedBookings += 1;
    const oldAvg = provider.responseTimeAvg || 0;
    const count = provider.responseCount || 0;
    provider.responseTimeAvg = ((oldAvg * count) + responseTimeMins) / (count + 1);
    provider.responseCount = count + 1;
    
    await provider.save();

    ApiResponse.success(res, 'Booking accepted', { booking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Start work on a booking
 * @route   PATCH /api/bookings/:id/start
 * @access  Private (Provider)
 */
const startBooking = async (req, res, next) => {
  try {
    const booking = await transitionBookingStatus(req, res, next, BOOKING_STATUS.IN_PROGRESS);
    ApiResponse.success(res, 'Booking started', { booking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Complete a booking
 * @route   PATCH /api/bookings/:id/complete
 * @access  Private (Provider)
 */
const completeBooking = async (req, res, next) => {
  try {
    const booking = await transitionBookingStatus(req, res, next, BOOKING_STATUS.COMPLETED, {
      completedAt: new Date(),
    });

    // Update provider stats
    const provider = await Provider.findById(booking.provider._id || booking.provider);
    if (provider) {
      provider.completedBookings += 1;
      provider.lastBookingAt = new Date();
      await provider.save();
      await RankingService.updateProviderRank(provider._id);
    }

    ApiResponse.success(res, 'Booking completed', { booking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel a booking
 * @route   PATCH /api/bookings/:id/cancel
 * @access  Private (User or Provider)
 */
const cancelBooking = async (req, res, next) => {
  try {
    const { cancellationReason } = req.body;

    const cancelledBy = req.user.role === 'provider' ? 'provider' : 'user';

    const booking = await transitionBookingStatus(req, res, next, BOOKING_STATUS.CANCELLED, {
      cancellationReason,
      cancelledBy,
    });

    ApiResponse.success(res, 'Booking cancelled', { booking });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getBookings,
  getBooking,
  acceptBooking,
  startBooking,
  completeBooking,
  cancelBooking,
};
