const { getRedisClient, checkRedisAvailable } = require('../config/redis');

// Constants
const CAPACITY_THRESHOLD_DEFAULT = 10; // Number of requests in 15 mins to trigger 1.0x baseline equivalent
const SURGE_MIN = 1.0;
const SURGE_MAX = 2.5;
const EXPIRATION_SECONDS = 15 * 60; // 15 minutes

/**
 * Gets the current 15-minute window bucket key
 * @param {string} category 
 * @returns {string}
 */
const getBucketKey = (category) => {
  // Discretize time into 15-minute intervals (900000 ms)
  const windowId = Math.floor(Date.now() / 900000);
  return `surge:requests:${category}:${windowId}`;
};

/**
 * Record a booking request to a category
 * @param {string} category 
 */
const recordBookingRequest = async (category) => {
  if (!checkRedisAvailable()) return;
  const client = getRedisClient();
  const key = getBucketKey(category);
  
  try {
    const currentCount = await client.incr(key);
    // If it's the first increment, set expire
    if (currentCount === 1) {
      await client.expire(key, EXPIRATION_SECONDS);
    }
  } catch (error) {
    console.error(`Surge Engine: Failed to record request for ${category}`, error);
  }
};

/**
 * Calculates time-of-day boosts dynamically based on current local time
 * Returns a multiplier addition (e.g., 0.20 means +20%)
 */
const getTimeOfDayBoost = () => {
  const date = new Date();
  const day = date.getDay(); // 0 is Sunday, 6 is Saturday
  const hour = date.getHours();

  // Weekend all-day boost
  if (day === 0 || day === 6) {
    return 0.15;
  }

  // Weekday boosts
  if (day >= 1 && day <= 5) {
    // 7 AM - 9 AM (not including 9:00:00 technically, but < 9 covers 7:00 to 8:59)
    if (hour >= 7 && hour < 9) {
      return 0.20;
    }
    // 5 PM - 8 PM (17:00 to 19:59)
    if (hour >= 17 && hour < 20) {
      return 0.30;
    }
  }

  return 0.0;
};

/**
 * Calculate the total dynamic surge multiplier for a given category
 * @param {string} category 
 * @returns {Promise<{ multiplier: number, reason: string, expiresAt: string }>}
 */
const calculateSurge = async (category) => {
  let multiplier = SURGE_MIN;
  let reasons = [];

  // Default fallback if redis is down
  if (!checkRedisAvailable()) {
    return {
      multiplier,
      reason: 'Standard Pricing (Redis offline)',
      expiresAt: new Date(Date.now() + 15 * 60000).toISOString()
    };
  }

  const client = getRedisClient();
  
  try {
    // Check manual override first
    const overrideKey = `surge:override:${category}`;
    const overrideDataStr = await client.get(overrideKey);
    
    if (overrideDataStr) {
      const { multiplier: overrideMulti, reason } = JSON.parse(overrideDataStr);
      return {
        multiplier: parseFloat(overrideMulti),
        reason: `Admin Override: ${reason}`,
        expiresAt: new Date(Date.now() + 60 * 60000).toISOString() // arbitrary 1hr for manual
      };
    }

    // 1. Calculate Demand Multiplier
    const key = getBucketKey(category);
    const requestsCountStr = await client.get(key);
    const requestCount = requestsCountStr ? parseInt(requestsCountStr, 10) : 0;
    
    // Check capacity override per category
    const capacityKey = `surge:capacity:${category}`;
    const capacityStr = await client.get(capacityKey);
    const capacityThreshold = capacityStr ? parseInt(capacityStr, 10) : CAPACITY_THRESHOLD_DEFAULT;

    // Base Multiplier Formula: (requests / capacity) -> Example: 15 / 10 = 1.5x
    // If requestCount is very low, this becomes < 1.0
    let baseMultiplier = 1.0;
    if (requestCount > 0) {
       baseMultiplier = requestCount / capacityThreshold;
    }
    
    // 2. Add Time of Day Boost
    const timeBoost = getTimeOfDayBoost();
    if (timeBoost > 0) {
      reasons.push('Peak Hours');
    }

    // Combine
    multiplier = baseMultiplier + timeBoost;

    // Clamp between MIN and MAX
    if (multiplier < SURGE_MIN) multiplier = SURGE_MIN;
    if (multiplier > SURGE_MAX) multiplier = SURGE_MAX;

    if (requestCount > capacityThreshold) {
      reasons.push('High Demand');
    }
    
    // Format output
    // Round to 2 decimal places carefully
    // 1.4111 -> 1.41
    multiplier = Math.round(multiplier * 100) / 100;

    // Determine the next window boundary
    const windowStartMs = Math.floor(Date.now() / 900000) * 900000;
    const expiresAtMs = windowStartMs + 900000; // Next 15 min mark

    return {
      multiplier,
      reason: reasons.length > 0 ? reasons.join(' & ') : 'Standard Pricing',
      expiresAt: new Date(expiresAtMs).toISOString()
    };

  } catch (error) {
    console.error(`Surge Engine: Failed to calculate surge for ${category}`, error);
    return {
      multiplier: SURGE_MIN,
      reason: 'Calculation Error Fallback',
      expiresAt: new Date(Date.now() + 15 * 60000).toISOString()
    };
  }
};

/**
 * Set an admin manual override for surge pricing on a category
 * @param {string} category 
 * @param {number} multiplier 
 * @param {string} reason 
 */
const setAdminOverride = async (category, multiplier, reason) => {
  if (!checkRedisAvailable()) throw new Error('Redis is unavailable');
  const client = getRedisClient();
  const key = `surge:override:${category}`;
  
  await client.set(key, JSON.stringify({
    multiplier,
    reason,
    setAt: new Date().toISOString()
  })); // Persist indefinitely until cleared
};

/**
 * Clear an admin manual override
 * @param {string} category 
 */
const clearAdminOverride = async (category) => {
  if (!checkRedisAvailable()) throw new Error('Redis is unavailable');
  const client = getRedisClient();
  const key = `surge:override:${category}`;
  
  await client.del(key);
};

module.exports = {
  recordBookingRequest,
  calculateSurge,
  setAdminOverride,
  clearAdminOverride,
  getBucketKey, // exposed for testing/admin dashboard stats
  CAPACITY_THRESHOLD_DEFAULT
};
