const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const TrackingSession = require('../models/TrackingSession');
const User = require('../models/User');

// --- Memory Stores for Processing ---
// providerId -> timestamp
const lastUpdateMap = new Map();
// providerId -> [{ lat, lng }]
const waypointsCache = new Map();
// providerId -> [{ speed }]
const speedCache = new Map();
// providerId -> { lat, lng, err } for Kalman Filter
const kalmanState = new Map();

// --- Configuration ---
const RATE_LIMIT_MS = 3000;
const NEARBY_THRESHOLD_KM = 0.5;

// --- Helper Functions ---

/**
 * 1D Kalman Filter step for smoothing
 * Q = Process Noise, R = Measurement Noise
 */
const applyKalman = (providerId, measLat, measLng) => {
  const Q = 0.00001;
  const R = 0.0001;

  if (!kalmanState.has(providerId)) {
    kalmanState.set(providerId, { lat: measLat, lng: measLng, P: 1 });
    return { lat: measLat, lng: measLng };
  }

  const state = kalmanState.get(providerId);

  // Prediction (static state assumption)
  let pPred = state.P + Q;

  // Update
  let K = pPred / (pPred + R);
  state.lat = state.lat + K * (measLat - state.lat);
  state.lng = state.lng + K * (measLng - state.lng);
  state.P = (1 - K) * pPred;

  return { lat: state.lat, lng: state.lng };
};

/**
 * Haversine distance in km between two lat/lng coordinates
 */
const getHaversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Handle incoming location:update events
 */
const handleLocationUpdate = async (io, socket, data) => {
  const { bookingId, lat, lng, accuracy, heading, speed, timestamp } = data;
  const providerUserId = socket.userId;

  try {
    // 1. Rate Limiting Check
    const key = providerUserId.toString();
    const now = Date.now();
    const lastUpdate = lastUpdateMap.get(key) || 0;
    
    if (now - lastUpdate < RATE_LIMIT_MS) {
      // Ignored due to rate limit
      return;
    }
    lastUpdateMap.set(key, now);

    // 2. Fetch Booking & Validate Privacy/Security
    const booking = await Booking.findById(bookingId).populate('user');
    if (!booking) return;

    if (booking.status !== 'accepted' && booking.status !== 'in_progress') {
       // Stop tracking if not accepted or active
       return;
    }

    // 3. Smooth Coordinates (Kalman)
    const smoothed = applyKalman(key, lat, lng);

    // 4. Dead Reckoning / Averages
    if (!speedCache.has(key)) speedCache.set(key, []);
    const speeds = speedCache.get(key);
    speeds.push(speed || 0);
    if (speeds.length > 3) speeds.shift();
    
    const avgSpeed = speeds.reduce((acc, s) => acc + s, 0) / speeds.length;
    // ensure a minimum speed of 10kmh for realistic ETA bounds when starting slowly
    const effectiveSpeed = Math.max(avgSpeed, 10); 

    // 5. Calculate Haversine ETA to Consumer
    // Booking.user has geoLoc: { coordinates: [lng, lat] }
    let distanceToConsumer = -1;
    let etaMinutes = -1;
    
    if (booking.user && booking.user.geoLoc && booking.user.geoLoc.coordinates.length === 2) {
      const consumerLng = booking.user.geoLoc.coordinates[0];
      const consumerLat = booking.user.geoLoc.coordinates[1];
      
      distanceToConsumer = getHaversineDistance(smoothed.lat, smoothed.lng, consumerLat, consumerLng);
      // time (hours) = distance / speed
      const etaHours = distanceToConsumer / effectiveSpeed;
      etaMinutes = Math.ceil(etaHours * 60);
    }

    // 6. DB History - Upsert TrackingSession
    // we use a background promise to not block the socket event
    TrackingSession.findOneAndUpdate(
      { bookingId },
      {
        $setOnInsert: { providerId: booking.provider, startedAt: new Date() },
        $set: { avgSpeedKmh: avgSpeed },
        $push: {
          waypoints: {
            $each: [{ lat: smoothed.lat, lng: smoothed.lng, timestamp: timestamp || new Date(), accuracy, heading, speed: avgSpeed }],
            $slice: -50 // retain only last 50 waypoints
          }
        }
      },
      { upsert: true }
    ).catch(e => console.error('Tracking DB Error:', e));

    // 7. Broadcast cleanly to tracking room
    const room = `booking:${bookingId}:tracking`;
    io.to(room).emit('tracking:position', {
      lat: smoothed.lat,
      lng: smoothed.lng,
      heading: heading || 0,
      distanceToConsumer: distanceToConsumer > 0 ? distanceToConsumer.toFixed(2) : null,
      etaMinutes,
      timestamp: Date.now()
    });

    // 8. Triggers (Nearby arrived)
    if (distanceToConsumer > 0 && distanceToConsumer <= NEARBY_THRESHOLD_KM) {
      io.to(room).emit('tracking:provider_nearby', {
        message: 'Provider is arriving shortly (within 500m).'
      });
    }

  } catch (error) {
    console.error('Location Update Exception:', error);
  }
};

/**
 * Handle location:arrived
 */
const handleProviderArrival = async (io, socket, data) => {
  const { bookingId } = data;
  try {
    const booking = await Booking.findById(bookingId);
    if (!booking) return;

    if (booking.status === 'accepted') {
       booking.status = 'in_progress';
       await booking.save();
    }

    const room = `booking:${bookingId}:tracking`;
    io.to(room).emit('tracking:arrived', {
      message: 'Provider has arrived at your location.',
      timestamp: Date.now()
    });
  } catch (error) {
    console.error(error);
  }
};

/**
 * Handle location:tracking_end
 */
const handleTrackingEnd = async (io, socket, data) => {
  const { bookingId } = data;
  
  try {
    const session = await TrackingSession.findOneAndUpdate(
      { bookingId },
      { endedAt: new Date() }
    );

    const room = `booking:${bookingId}:tracking`;
    io.to(room).emit('tracking:ended', {
      message: 'Tracking session has concluded.',
      timestamp: Date.now()
    });
    
    // Clear caches
    if (session && kalmanState.has(socket.userId.toString())) {
       kalmanState.delete(socket.userId.toString());
       speedCache.delete(socket.userId.toString());
       lastUpdateMap.delete(socket.userId.toString());
    }

  } catch (error) {
    console.error(error);
  }
};

module.exports = {
  handleLocationUpdate,
  handleProviderArrival,
  handleTrackingEnd
};
