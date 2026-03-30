const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');
const RankingService = require('../services/ranking.service');
const { emitToUser } = require('../services/socket.service');
const { BOOKING_STATUS } = require('../utils/constants');

/**
 * @desc    Create a review for a completed booking
 * @route   POST /api/reviews
 * @access  Private (User)
 */
const createReview = async (req, res, next) => {
  try {
    const { booking: bookingId, rating, comment } = req.body;

    // Verify booking exists and belongs to user
    const booking = await Booking.findById(bookingId)
      .populate({
        path: 'provider',
        populate: { path: 'user', select: '_id name' },
      });

    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      throw ApiError.forbidden('You can only review your own bookings');
    }

    // Must be completed
    if (booking.status !== BOOKING_STATUS.COMPLETED) {
      throw ApiError.badRequest('You can only review completed bookings');
    }

    // Check if already reviewed
    if (booking.isReviewed) {
      throw ApiError.conflict('This booking has already been reviewed');
    }

    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      throw ApiError.conflict('A review already exists for this booking');
    }

    // --- Fake Review Detection (Basic) ---
    let isFlagged = false;
    const providerId = booking.provider._id;

    // 1. Same user reviews same provider multiple times quickly (within 7 days)
    const recentUserReview = await Review.findOne({
      user: req.user._id,
      provider: providerId,
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });
    if (recentUserReview) {
      isFlagged = true;
      console.warn(`[Spam Detection] User ${req.user._id} reviewed provider ${providerId} too frequently.`);
    }

    // 2. Sudden spike in ratings (e.g., more than 5 reviews for this provider in 24 hours)
    const recentProviderReviews = await Review.countDocuments({
      provider: providerId,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });
    if (recentProviderReviews >= 5) {
      isFlagged = true;
      console.warn(`[Spam Detection] Provider ${providerId} received a spike in ratings.`);
    }

    // Create review
    const review = await Review.create({
      booking: bookingId,
      user: req.user._id,
      provider: providerId,
      rating,
      comment,
      isFlagged,
    });

    // Mark booking as reviewed
    booking.isReviewed = true;
    await booking.save();

    // Update provider's average rating and review count
    const provider = await Provider.findById(booking.provider._id);
    if (provider) {
      const allReviews = await Review.find({ provider: provider._id });
      const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
      provider.avgRating = Math.round((totalRating / allReviews.length) * 10) / 10;
      provider.totalReviews = allReviews.length;
      await provider.save();

      // Recalculate rank
      await RankingService.updateProviderRank(provider._id);

      // Notify provider
      const io = req.app.get('io');
      if (io && provider.user) {
        emitToUser(io, provider.user.toString(), 'review:new', {
          message: `New ${rating}-star review from ${req.user.name}`,
          review,
        });
      }
    }

    const populatedReview = await Review.findById(review._id)
      .populate('user', 'name')
      .populate('booking', 'service scheduledDate');

    ApiResponse.created(res, 'Review submitted successfully', { review: populatedReview });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get reviews for a provider
 * @route   GET /api/reviews/provider/:id
 * @access  Public
 */
const getProviderReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const providerId = req.params.id;

    const provider = await Provider.findById(providerId);
    if (!provider) {
      throw ApiError.notFound('Provider not found');
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Review.countDocuments({ provider: providerId });

    const reviews = await Review.find({ provider: providerId })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    ApiResponse.paginated(res, 'Reviews retrieved', reviews, {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createReview, getProviderReviews };
