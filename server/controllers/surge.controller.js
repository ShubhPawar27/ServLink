const surgeEngine = require('../services/surgeEngine');
const { getRedisClient, checkRedisAvailable } = require('../config/redis');

/**
 * @desc    Get current surge multiplier for a category
 * @route   GET /api/surge/:category
 * @access  Public (or authenticated user)
 */
exports.getSurgeMultiplier = async (req, res, next) => {
  try {
    const { category } = req.params;
    
    if (!category) {
      return res.status(400).json({ success: false, message: 'Category is required' });
    }

    const surgeData = await surgeEngine.calculateSurge(category);
    
    res.status(200).json({
      success: true,
      data: surgeData
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Set manual admin override for surge
 * @route   POST /api/surge/override
 * @access  Private/Admin
 */
exports.setSurgeOverride = async (req, res, next) => {
  try {
    const { category, multiplier, reason } = req.body;
    
    if (!category || !multiplier || !reason) {
      return res.status(400).json({ 
        success: false, 
        message: 'Category, multiplier, and reason are required' 
      });
    }

    if (multiplier < 1.0 || multiplier > 10.0) {
       return res.status(400).json({
         success: false,
         message: 'Multiplier must be between 1.0 and 10.0'
       });
    }

    await surgeEngine.setAdminOverride(category, multiplier, reason);

    res.status(200).json({
      success: true,
      message: `Surge override set to ${multiplier}x for ${category} (${reason})`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Clear manual admin override for surge
 * @route   DELETE /api/surge/override/:category
 * @access  Private/Admin
 */
exports.clearSurgeOverride = async (req, res, next) => {
  try {
    const { category } = req.params;
    
    if (!category) {
      return res.status(400).json({ success: false, message: 'Category is required' });
    }

    await surgeEngine.clearAdminOverride(category);

    res.status(200).json({
      success: true,
      message: `Surge override cleared for ${category}`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all surge active statuses (For Admin dashboard)
 * @route   GET /api/surge/admin/status
 * @access  Private/Admin
 */
exports.getAllSurgeStatus = async (req, res, next) => {
  try {
    // We would typically loop over all known categories from the Service model.
    // For simplicity, we just fetch from DB or known categories.
    const Service = require('../models/Service');
    const categories = await Service.distinct('category');
    
    let statuses = [];
    
    for (const cat of categories) {
      const surgeData = await surgeEngine.calculateSurge(cat);
      let requestCount = 0;
      
      if (checkRedisAvailable()) {
         const client = getRedisClient();
         const bucketKey = surgeEngine.getBucketKey(cat);
         const countStr = await client.get(bucketKey);
         requestCount = countStr ? parseInt(countStr, 10) : 0;
      }

      statuses.push({
        category: cat,
        multiplier: surgeData.multiplier,
        reason: surgeData.reason,
        expiresAt: surgeData.expiresAt,
        requestCount,
        capacity: surgeEngine.CAPACITY_THRESHOLD_DEFAULT
      });
    }

    res.status(200).json({
      success: true,
      data: statuses
    });
  } catch (error) {
    next(error);
  }
};
