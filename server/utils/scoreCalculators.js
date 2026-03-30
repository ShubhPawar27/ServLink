const { calculateDistance } = require('./haversine');

/**
 * Normalizes a 1-5 rating to 0-1
 */
const getRatingScore = (rating) => {
  return (rating || 0) / 5;
};

/**
 * Calculates completion rate (0-1)
 */
const getCompletionRateScore = (completedJobs, totalJobs) => {
  if (!totalJobs || totalJobs === 0) return 0.5; // Default if no jobs
  return completedJobs / totalJobs;
};

/**
 * Converts average response time (in minutes) to a score
 */
const getResponseScore = (responseTimeAvg, hasData) => {
  if (!hasData) return 0.6; // Default if no data
  
  if (responseTimeAvg <= 2) return 1;
  if (responseTimeAvg <= 5) return 0.8;
  if (responseTimeAvg <= 10) return 0.5;
  return 0.2;
};

/**
 * Calculates distance score using Haversine output
 */
const getDistanceScore = (distanceKm) => {
  if (distanceKm === null || distanceKm === undefined) return 0.5; // Default if missing location
  
  if (distanceKm <= 2) return 1;
  if (distanceKm <= 5) return 0.8;
  if (distanceKm <= 10) return 0.5;
  return 0.2;
};

/**
 * Calculates availability score based on configured days
 */
const getAvailabilityScore = (availableDays) => {
  if (!availableDays || availableDays.length === 0) return 0.2; // Unavailable
  if (availableDays.length === 7) return 1; // Fully available
  return 0.5; // Partially available
};

module.exports = {
  getRatingScore,
  getCompletionRateScore,
  getResponseScore,
  getDistanceScore,
  getAvailabilityScore
};
