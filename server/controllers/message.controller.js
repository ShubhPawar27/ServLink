const Message = require('../models/Message');
const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');
const { emitToUser } = require('../services/socket.service');

/**
 * @desc    Get messages for a specific booking
 * @route   GET /api/messages/:bookingId
 * @access  Private
 */
exports.getMessages = async (req, res, next) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId).populate('provider');
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    // Verify access (must be user, provider of the booking, or admin)
    const isUser = booking.user.toString() === req.user._id.toString();
    const provider = await Provider.findOne({ user: req.user._id });
    const isProvider = provider && booking.provider._id.toString() === provider._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isUser && !isProvider && !isAdmin) {
      throw ApiError.forbidden('You are not authorized to view these messages');
    }

    const messages = await Message.find({ bookingId })
      .populate('sender', 'name')
      .sort({ createdAt: 1 }); // Oldest first for chat

    ApiResponse.success(res, 'Messages retrieved', { messages });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send a message in a booking chat
 * @route   POST /api/messages/:bookingId
 * @access  Private
 */
exports.sendMessage = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      throw ApiError.badRequest('Message content is required');
    }

    const booking = await Booking.findById(bookingId).populate('provider');
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    // Determine sender and recipient
    const isUser = booking.user.toString() === req.user._id.toString();
    const providerObj = await Provider.findById(booking.provider._id);
    const isProviderObj = await Provider.findOne({ user: req.user._id });
    const isProvider = isProviderObj && booking.provider._id.toString() === isProviderObj._id.toString();

    if (!isUser && !isProvider) {
      throw ApiError.forbidden('Only the involved user or provider can send messages');
    }

    const recipientUserId = isUser 
      ? providerObj.user.toString() 
      : booking.user.toString();

    // Create the message in DB
    const message = await Message.create({
      bookingId,
      sender: req.user._id,
      content,
    });

    // Populate sender name for emission
    const populatedMessage = await Message.findById(message._id).populate('sender', 'name');

    // Emit via Socket.io
    const io = req.app.get('io');
    if (io) {
      emitToUser(io, recipientUserId, 'chat:receiveMessage', { message: populatedMessage });
    }

    ApiResponse.created(res, 'Message sent', { message: populatedMessage });
  } catch (error) {
    next(error);
  }
};
