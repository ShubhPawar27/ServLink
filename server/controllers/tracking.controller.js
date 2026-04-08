const TrackingSession = require('../models/TrackingSession');
const Booking = require('../models/Booking');

/**
 * @desc    Get latest tracking position for fallback polling
 * @route   GET /api/tracking/:bookingId/latest
 * @access  Private
 */
exports.getLatestPosition = async (req, res, next) => {
  try {
    const { bookingId } = req.params;

    // Security/Privacy checks
    const booking = await Booking.findById(bookingId).populate('user provider');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Role verification
    const isUser = booking.user._id.toString() === req.user._id.toString();
    const isProvider = booking.provider.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isUser && !isProvider && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to tracking data' });
    }

    if (booking.status !== 'accepted' && booking.status !== 'in_progress') {
      return res.status(400).json({ 
        success: false, 
        message: 'Tracking is not active for this booking',
        isScrubbed: true 
      });
    }

    const session = await TrackingSession.findOne({ bookingId });
    if (!session || !session.waypoints || session.waypoints.length === 0) {
      return res.status(404).json({ success: false, message: 'No tracking data available yet' });
    }

    // Get the very last waypoint via plain array popping
    const latestWaypoint = session.waypoints[session.waypoints.length - 1];

    res.status(200).json({
      success: true,
      data: {
        lat: latestWaypoint.lat,
        lng: latestWaypoint.lng,
        heading: latestWaypoint.heading,
        timestamp: latestWaypoint.timestamp,
        speed: latestWaypoint.speed,
        etaMinutes: -1, // Fallback mode won't actively recalculate precise Haversine ETA due to performance
        distanceToConsumer: -1
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate a shareable 4h JWT tracking link
 * @route   POST /api/tracking/:bookingId/share
 * @access  Private (User/Consumer)
 */
exports.generateShareUrl = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the consumer can share tracking URLs' });
    }

    // Generate JWT
    const jwt = require('jsonwebtoken');
    const shareToken = jwt.sign(
      { bookingId, role: 'guest' }, 
      process.env.JWT_SECRET, 
      { expiresIn: '4h' }
    );

    const shareUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/track/${bookingId}?token=${shareToken}`;

    res.status(200).json({
      success: true,
      data: {
        shareUrl
      }
    });
  } catch (error) {
    next(error);
  }
};
