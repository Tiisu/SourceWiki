import cacheService from '../services/cacheService.js';

/**
 * Middleware to cache GET request responses
 * @param {number} ttl - Time to live in seconds (default: 300 = 5 minutes)
 * @param {Function} keyGenerator - Function to generate cache key from request
 */
export const cacheMiddleware = (ttl = 300, keyGenerator = null) => {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    try {
      // Generate cache key
      const cacheKey = keyGenerator 
        ? keyGenerator(req) 
        : `route:${req.originalUrl}`;

      // Try to get from cache
      const cached = await cacheService.get(cacheKey);
      
      if (cached) {
        return res.status(200).json(cached);
      }

      // Store original res.json
      const originalJson = res.json.bind(res);

      // Override res.json to cache the response
      res.json = function(data) {
        // Cache the response data
        cacheService.set(cacheKey, data, ttl).catch(err => {
          console.error('Failed to cache response:', err.message);
        });

        // Send the response
        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error.message);
      next();
    }
  };
};

/**
 * Cache key generator for submission lists
 */
export const submissionListCacheKey = (req) => {
  const { country, category, status, search, page, limit } = req.query;
  return cacheService.submissionsKey({ country, category, status, search, page, limit });
};

/**
 * Cache key generator for submission stats
 */
export const submissionStatsCacheKey = (req) => {
  const { country } = req.query;
  return cacheService.submissionStatsKey(country);
};

/**
 * Cache key generator for leaderboard
 */
export const leaderboardCacheKey = (req) => {
  const { country, limit } = req.query;
  return cacheService.leaderboardKey(country, limit);
};

/**
 * Cache key generator for country stats
 */
export const countryStatsCacheKey = (req) => {
  return cacheService.countryStatsKey(req.params.code);
};
