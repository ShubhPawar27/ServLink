const mongoose = require('mongoose');

const trackingSessionSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
    },
    waypoints: [
      {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
        timestamp: { type: Date, required: true },
        accuracy: { type: Number, default: 0 },
        heading: { type: Number, default: 0 },
        speed: { type: Number, default: 0 },
      },
    ],
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
    },
    totalDistanceKm: {
      type: Number,
      default: 0,
    },
    avgSpeedKmh: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// TTL index: Delete document 48 hours after `endedAt` or `createdAt` (if never ended properly)
// We set TTL index on `createdAt` with a large time (e.g. 7 days as fallback), but wait
// To dynamically delete 48h after "endedAt", MongoDB allows indexing a sparse field.
trackingSessionSchema.index({ endedAt: 1 }, { expireAfterSeconds: 172800 }); // 48 hours

module.exports = mongoose.model('TrackingSession', trackingSessionSchema);
