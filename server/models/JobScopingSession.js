const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false } // no nested IDs needed for raw messages
);

const jobScopingSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      required: true,
    },
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    messages: [messageSchema],
    finalEstimate: {
      jobType: String,
      complexity: {
        type: String,
        enum: ['minor_repair', 'standard_service', 'complex_job', 'emergency'],
      },
      estimatedDuration: String,
      priceRange: {
        min: Number,
        max: Number,
        currency: { type: String, default: 'INR' },
      },
      recommendedTier: String,
      clarifications: [String],
      warningFlags: [String],
    },
    convertedToBooking: {
      type: Boolean,
      default: false,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      sparse: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('JobScopingSession', jobScopingSessionSchema);
