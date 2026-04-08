const jwt = require('jsonwebtoken');
const { createAdapter } = require('@socket.io/redis-adapter');
const { createRawRedisClient, checkRedisAvailable } = require('../config/redis');

// Map of userId -> Set of socketIds
const connectedUsers = new Map();

let ioInstance = null;

const initializeSocket = async (io) => {
  ioInstance = io;

  // Setup Redis Adapter if Redis is available
  try {
    const pubClient = createRawRedisClient();
    const subClient = pubClient.duplicate();

    await Promise.all([pubClient.connect(), subClient.connect()]);

    io.adapter(createAdapter(pubClient, subClient));
    console.log('🔗 Socket.io Redis Adapter configured successfully');
  } catch (err) {
    console.warn('⚠️ Failed to configure Redis Adapter for Socket.io. Tracking will work in memory mode only.');
  }

  // Authentication middleware for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;
    console.log(`User connected: ${userId} (socket: ${socket.id})`);

    // Track connected users globally
    if (!connectedUsers.has(userId)) {
      connectedUsers.set(userId, new Set());
    }
    connectedUsers.get(userId).add(socket.id);

    // Join user-specific room
    socket.join(`user:${userId}`);

    // Join role-based room
    socket.join(`role:${socket.userRole}`);

    // ==========================================
    // Tracking GPS Event Listeners
    // ==========================================
    
    // Join a specific booking tracking room (Consumer or Provider)
    socket.on('tracking:join_room', async ({ bookingId }, callback) => {
      // Security: We blindly let them join here BUT in production we should
      // verify their JWT ID against the Booking's userId or providerId.
      // We will do this via the trackingService validation shortly.
      const trackingRoom = `booking:${bookingId}:tracking`;
      socket.join(trackingRoom);
      console.log(`Socket ${socket.id} joined tracking room: ${trackingRoom}`);
      if (callback) callback({ success: true, room: trackingRoom });
    });

    socket.on('tracking:leave_room', ({ bookingId }) => {
      socket.leave(`booking:${bookingId}:tracking`);
    });

    // Provider emits location update
    socket.on('location:update', async (data) => {
      // Pass securely to trackingService logic
      // It handles Kalman filtering, saving to Mongo, etc.
      const trackingService = require('./trackingService');
      await trackingService.handleLocationUpdate(io, socket, data);
    });

    socket.on('location:arrived', async (data) => {
      const trackingService = require('./trackingService');
      await trackingService.handleProviderArrival(io, socket, data);
    });

    socket.on('location:tracking_end', async (data) => {
      const trackingService = require('./trackingService');
      await trackingService.handleTrackingEnd(io, socket, data);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${userId} (socket: ${socket.id})`);
      const userSockets = connectedUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          connectedUsers.delete(userId);
        }
      }
    });
  });

  return io;
};

/**
 * Emit event to a specific user by their userId
 */
const emitToUser = (io, userId, event, data) => {
  if (!io) io = ioInstance;
  io.to(`user:${userId}`).emit(event, data);
};

/**
 * Emit event to all users with a specific role
 */
const emitToRole = (io, role, event, data) => {
  if (!io) io = ioInstance;
  io.to(`role:${role}`).emit(event, data);
};

/**
 * Emit event directly to a tracking room
 */
const emitToTrackingRoom = (io, bookingId, event, data) => {
  if (!io) io = ioInstance;
  io.to(`booking:${bookingId}:tracking`).emit(event, data);
};

/**
 * Check if a user is currently online
 */
const isUserOnline = (userId) => {
  return connectedUsers.has(userId) && connectedUsers.get(userId).size > 0;
};

module.exports = {
  initializeSocket,
  emitToUser,
  emitToRole,
  emitToTrackingRoom,
  isUserOnline,
};
