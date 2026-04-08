const { getRedisClient, checkRedisAvailable } = require('../config/redis');
const ApiError = require('../utils/apiError');

/**
 * Ensures users do not exploit the AI integration endpoint.
 * Limits users to creating a maximum of 3 scoping sessions every 24 hours.
 */
const aiSessionRateLimiter = async (req, res, next) => {
  try {
    if (!checkRedisAvailable()) {
      return next(); // Pass through if Redis is completely down
    }

    const client = getRedisClient();
    const userId = req.user._id.toString();
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const key = `ai_usage:${userId}:${today}`;

    // Get current usage safely
    const currentUsageStr = await client.get(key);
    const currentUsage = currentUsageStr ? parseInt(currentUsageStr, 10) : 0;

    if (currentUsage >= 3) {
      return next(ApiError.badRequest('You have reached the daily limit of 3 AI scoping sessions. Please try again tomorrow.'));
    }

    next();
  } catch (error) {
    console.error('AI Rate Limiter Error:', error);
    next();
  }
};

/**
 * Increment the AI session usage for the user. 
 * Should be called only when a session is successfully successfully initiated.
 */
const incrementAiSessionUsage = async (userId) => {
  try {
    if (!checkRedisAvailable()) return;
    const client = getRedisClient();
    const today = new Date().toISOString().split('T')[0];
    const key = `ai_usage:${userId.toString()}:${today}`;

    const usage = await client.incr(key);
    if (usage === 1) {
      await client.expire(key, 24 * 60 * 60); // TTL 24 hours
    }
  } catch (error) {
    console.error('AI Increment Error:', error);
  }
};

module.exports = {
  aiSessionRateLimiter,
  incrementAiSessionUsage
};
