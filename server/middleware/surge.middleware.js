const surgeEngine = require('../services/surgeEngine');
const Service = require('../models/Service');
const ApiError = require('../utils/apiError');

/**
 * Middleware to inject dynamic surge pricing data into booking request.
 * Must be placed after authentication and before booking controller logic.
 */
const injectSurgePrice = async (req, res, next) => {
  try {
    const { service: serviceId } = req.body;
    
    // We only want to inject surge data on creation, skipping if service is missing
    if (!serviceId) {
      return next();
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      throw ApiError.notFound('Service not found for surge calculation');
    }

    const category = service.category;

    // 1. Calculate and fetch the surge data
    const surgeData = await surgeEngine.calculateSurge(category);

    // 2. Add an increment to the request bucket for this category
    // This runs asynchronously in background to not block the response unnecessarily
    surgeEngine.recordBookingRequest(category).catch(err => {
        console.error('Failed to async record booking request:', err);
    });

    // 3. Inject it into the request object
    req.surgeData = {
      multiplier: surgeData.multiplier,
      reason: surgeData.reason,
      calculatedAt: new Date()
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = injectSurgePrice;
