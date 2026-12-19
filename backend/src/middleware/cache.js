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
        // Replay the cached response with the original status code
        return res.status(cached.statusCode || 200).json(cached.body);
      }

      // Store original res.json
      const originalJson = res.json.bind(res);

      // Override res.json to cache the response
      res.json = function(data) {
        // Only cache successful 2xx responses to prevent caching error responses
        // Error responses (4xx, 5xx) should NOT be cached as they may be transient
        // or contain sensitive error information that shouldn't be persisted
        if (res.statusCode >= 200 && res.statusCode < 300) {
          // Cache both the response data and status code
          cacheService.set(cacheKey, {
            statusCode: res.statusCode,
            body: data
          }, ttl).catch(err => {
            console.error('Failed to cache response:', err.message);
          });
        }

        // Send the response (always, regardless of caching)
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
  const { country, category, status, search, submitter, credibility, fileType, sort, page, limit } = req.query;
  return cacheService.submissionsKey({
    country, category, status, search, submitter, credibility, fileType, sort, page, limit
  });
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

/**
 * Cache key generator for single submission
 */
export const submissionCacheKey = (req) => {
  return cacheService.submissionKey(req.params.id);
};

/**
 * Cache key generator for user profile
 */
export const userProfileCacheKey = (req) => {
  return cacheService.userProfileKey(req.params.id);
};

/**
 * Cache key generator for country submissions list
 */
export const countrySubmissionsCacheKey = (req) => {
  const { code } = req.params;
  const { page, limit, status, category } = req.query;
  return `submissions:country:${code}:${category || 'all'}:${status || 'all'}:p${page || 1}:l${limit || 20}`;
};

/**
 * Cache key generator for country list
 */
export const countryListCacheKey = (req) => {
  const { page, limit, search, sortBy } = req.query;
  return `countries:list:${sortBy || 'submissions'}:${search || 'none'}:p${page || 1}:l${limit || 20}`;
};
