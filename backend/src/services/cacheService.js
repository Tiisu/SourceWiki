import { createClient } from 'redis';
import config from '../config/config.js';

class CacheService {
  constructor() {
    this.client = null;
    this.isEnabled = process.env.REDIS_ENABLED === 'true';
    this.defaultTTL = parseInt(process.env.REDIS_TTL, 10) || 300; // 5 minutes default
  }

  async connect() {
    if (!this.isEnabled) {
      console.log('Redis caching is disabled');
      return;
    }

    try {
      this.client = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        socket: {
          reconnectStrategy: (retries) => {
            if (retries > 10) {
              console.log('Redis: Too many retries, stopping reconnection');
              return new Error('Redis connection failed');
            }
            return retries * 100; // Exponential backoff
          }
        }
      });

      this.client.on('error', (err) => {
        console.error('Redis Client Error:', err);
      });

      this.client.on('connect', () => {
        console.log('Redis connected successfully');
      });

      await this.client.connect();
    } catch (error) {
      console.error('Failed to connect to Redis:', error.message);
      this.isEnabled = false; // Disable caching if connection fails
    }
  }

  async disconnect() {
    if (this.client && this.client.isOpen) {
      await this.client.quit();
      console.log('Redis connection closed');
    }
  }

  /**
   * Get a value from cache
   * @param {string} key - Cache key
   * @returns {Promise<any|null>} Parsed value or null
   */
  async get(key) {
    if (!this.isEnabled || !this.client?.isOpen) return null;

    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error.message);
      return null;
    }
  }

  /**
   * Set a value in cache
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} [ttl] - Time to live in seconds (optional)
   */
  async set(key, value, ttl = this.defaultTTL) {
    if (!this.isEnabled || !this.client?.isOpen) return;

    try {
      await this.client.setEx(key, ttl, JSON.stringify(value));
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error.message);
    }
  }

  /**
   * Delete a specific key
   * @param {string} key - Cache key
   */
  async del(key) {
    if (!this.isEnabled || !this.client?.isOpen) return;

    try {
      await this.client.del(key);
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error.message);
    }
  }

  /**
   * Delete all keys matching a pattern
   * @param {string} pattern - Key pattern (e.g., 'submissions:*')
   */
  async delPattern(pattern) {
    if (!this.isEnabled || !this.client?.isOpen) return;

    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(keys);
      }
    } catch (error) {
      console.error(`Cache delete pattern error for ${pattern}:`, error.message);
    }
  }

  /**
   * Clear all cache
   */
  async flush() {
    if (!this.isEnabled || !this.client?.isOpen) return;

    try {
      await this.client.flushAll();
    } catch (error) {
      console.error('Cache flush error:', error.message);
    }
  }

  /**
   * Cache wrapper for async functions
   * @param {string} key - Cache key
   * @param {Function} fn - Function to execute if cache miss
   * @param {number} [ttl] - Time to live in seconds
   * @returns {Promise<any>}
   */
  async wrap(key, fn, ttl = this.defaultTTL) {
    // Try to get from cache
    const cached = await this.get(key);
    if (cached !== null) {
      return cached;
    }

    // Execute function and cache result
    const result = await fn();
    await this.set(key, result, ttl);
    return result;
  }

  /**
   * Generate cache key for submissions list
   */
  submissionsKey(filters = {}) {
    // Every filter the list endpoint reads must be part of the key, or one
    // filtered list would be served for another
    const { country, category, status, search, submitter, credibility, fileType, sort, page, limit } = filters;
    return `submissions:list:${country || 'all'}:${category || 'all'}:${status || 'all'}:${search || 'none'}` +
      `:u${submitter || 'all'}:c${credibility || 'all'}:f${fileType || 'all'}:s${sort || 'default'}` +
      `:p${page || 1}:l${limit || 20}`;
  }

  /**
   * Generate cache key for submission stats
   */
  submissionStatsKey(country = null) {
    return `submissions:stats:${country || 'global'}`;
  }

  /**
   * Generate cache key for single submission
   */
  submissionKey(id) {
    return `submission:${id}`;
  }

  /**
   * Generate cache key for user leaderboard
   */
  leaderboardKey(country = null, limit = 20) {
    return `users:leaderboard:${country || 'global'}:${limit}`;
  }

  /**
   * Generate cache key for country stats
   */
  countryStatsKey(countryCode) {
    return `country:stats:${countryCode}`;
  }

  /**
   * Generate cache key for user profile
   */
  userProfileKey(userId) {
    return `user:profile:${userId}`;
  }

  /**
   * Invalidate all submission-related caches
   */
  async invalidateSubmissions() {
    await this.delPattern('submissions:*');
    await this.delPattern('submission:*'); // Single submission keys
    await this.delPattern('country:stats:*');
    await this.delPattern('countries:list:*'); // Country list cache
    await this.delPattern('route:/api/submissions*'); // Route-based cache keys
    await this.delPattern('route:/api/countries*'); // Country submissions lists
    console.log('Invalidated submission caches');
  }

  /**
   * Invalidate user-related caches
   */
  async invalidateUsers() {
    await this.delPattern('users:*');
    await this.delPattern('user:*');
    await this.delPattern('route:/api/users*'); // Route-based cache keys
    console.log('Invalidated user caches');
  }

  /**
   * Invalidate specific country caches
   */
  async invalidateCountry(countryCode) {
    await this.delPattern(`submissions:list:${countryCode}:*`);
    await this.delPattern(`submissions:country:${countryCode}:*`); // Country submissions list
    await this.del(this.countryStatsKey(countryCode));
    await this.delPattern(`route:/api/countries/${countryCode}*`); // Country-specific routes
    await this.delPattern('countries:list:*'); // Country list cache
    console.log(`Invalidated caches for country: ${countryCode}`);
  }
}

// Singleton instance
const cacheService = new CacheService();

export default cacheService;
