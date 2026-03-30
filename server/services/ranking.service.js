const Provider = require('../models/Provider');
const { RANKING_WEIGHTS } = require('../utils/constants');
const { 
  getRatingScore, 
  getCompletionRateScore, 
  getResponseScore, 
  getDistanceScore, 
  getAvailabilityScore 
} = require('../utils/scoreCalculators');
const { calculateDistance } = require('../utils/haversine');

class RankingService {
  /**
   * Calculates dynamic rank for a provider, allowing injection of user coordinates for distance score.
   */
  static calculateDynamicRank(provider, userLat = null, userLon = null) {
    const { RATING, COMPLETION_RATE, RESPONSE_SCORE, DISTANCE_SCORE, AVAILABILITY_SCORE } = RANKING_WEIGHTS;

    const ratingNormalized = getRatingScore(provider.avgRating);
    const completionRate = getCompletionRateScore(provider.completedBookings, provider.totalBookings);
    const responseScore = getResponseScore(provider.responseTimeAvg, provider.responseCount > 0);
    const availabilityScore = getAvailabilityScore(provider.availability?.days);

    // Dynamic Distance Score
    let distanceKm = null;
    if (userLat !== null && userLon !== null && provider.geoLoc && provider.geoLoc.coordinates.length === 2) {
      const [provLon, provLat] = provider.geoLoc.coordinates;
      distanceKm = calculateDistance(userLat, userLon, provLat, provLon);
    }
    const distanceScore = getDistanceScore(distanceKm);

    // Final Score
    const finalScore = 
      (ratingNormalized * RATING) +
      (completionRate * COMPLETION_RATE) +
      (responseScore * RESPONSE_SCORE) +
      (distanceScore * DISTANCE_SCORE) +
      (availabilityScore * AVAILABILITY_SCORE);

    return Number(finalScore.toFixed(4));
  }

  /**
   * Statically recalculate rank score (assuming default distance) and save.
   */
  static async updateProviderRank(providerId) {
    const provider = await Provider.findById(providerId);
    if (!provider) return null;

    provider.rankScore = this.calculateDynamicRank(provider); // No user coords, defaults to 0.5 distance score
    await provider.save();
    return provider;
  }
}

module.exports = RankingService;
