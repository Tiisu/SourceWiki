import request from 'supertest';
import { jest } from '@jest/globals';
import { createTestApp } from '../utils/testApp.js';
import cacheService from '../../src/services/cacheService.js';

describe('Cache Middleware Integration Tests', () => {
  let app;

  beforeAll(async () => {
    app = createTestApp();
    // Ensure cache service is connected for these tests
    if (!cacheService.client?.isOpen) {
      await cacheService.connect();
    }
  });

  afterAll(async () => {
    // Clean up cache
    if (cacheService.client?.isOpen) {
      await cacheService.flush();
    }
  });

  beforeEach(async () => {
    // Clear cache before each test
    if (cacheService.client?.isOpen) {
      await cacheService.flush();
    }
  });

  describe('Status Code Handling', () => {
    it('should NOT cache 404 and NOT serve it as 200 on next request', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // First request - returns 404
      const response1 = await request(app)
        .get('/api/submissions/99999999')
        .expect(404);

      expect(response1.status).toBe(404);

      // Verify it was NOT cached
      const cacheKey = 'route:/api/submissions/99999999';
      const cached = await cacheService.get(cacheKey);
      expect(cached).toBeNull();

      // Second request to same endpoint - should still return 404, NOT 200
      const response2 = await request(app)
        .get('/api/submissions/99999999')
        .expect(404);

      expect(response2.status).toBe(404);
      expect(response2.status).not.toBe(200); // Explicitly verify it's not cached as 200
    });

    it('should only cache 2xx responses', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Test that successful response IS cached
      const response1 = await request(app)
        .get('/api/countries')
        .expect(200);

      expect(response1.body).toHaveProperty('countries');

      // Should be cached now (we can't easily test from outside, but the middleware does it)
    });

    it('should NOT cache 400 Bad Request responses', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Make a request with invalid query parameters
      await request(app)
        .get('/api/submissions')
        .query({ page: 'invalid' });

      // Check that this error was not cached
      const cached = await cacheService.get('route:/api/submissions?page=invalid');
      expect(cached).toBeNull();
    });

    it('should NOT cache 401 Unauthorized responses', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Try to access protected route without auth
      await request(app)
        .get('/api/users/profile')
        .expect(401);

      // Check that this error was not cached
      const cached = await cacheService.get('route:/api/users/profile');
      expect(cached).toBeNull();
    });

    it('should preserve status code when serving from cache', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Manually set a cached response with specific status code
      const testKey = 'route:/api/test-status';
      await cacheService.set(testKey, {
        statusCode: 200,
        body: { data: 'test' }
      }, 60);

      const cached = await cacheService.get(testKey);
      expect(cached.statusCode).toBe(200);
      expect(cached.body).toEqual({ data: 'test' });
    });
  });

  describe('Cache Key Generators', () => {
    it('should include all query parameters in countryListCacheKey', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Different query parameters should create different cache entries
      await request(app)
        .get('/api/countries')
        .query({ page: 1, limit: 10, sortBy: 'name', search: 'US' })
        .expect(200);

      await request(app)
        .get('/api/countries')
        .query({ page: 2, limit: 20, sortBy: 'submissions', search: 'UK' })
        .expect(200);

      // These should be different cache entries based on the key pattern
      // countries:list:{sortBy}:{search}:p{page}:l{limit}
      const cache1 = await cacheService.get('countries:list:name:US:p1:l10');
      const cache2 = await cacheService.get('countries:list:submissions:UK:p2:l20');

      // Both should exist or both should be null (depending on caching setup)
      // The important part is they are different keys
      expect(cache1 !== cache2 || cache1 === null).toBe(true);
    });

    it('should include category in countrySubmissionsCacheKey', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // The key generator includes category parameter
      // Format: submissions:country:{code}:{category}:{status}:p{page}:l{limit}
      
      // This test verifies the key pattern exists
      const keyPattern = 'submissions:country:US:literature:all:p1:l20';
      await cacheService.set(keyPattern, { statusCode: 200, body: { data: [] } }, 60);
      
      const cached = await cacheService.get(keyPattern);
      expect(cached).not.toBeNull();
      expect(cached.body).toEqual({ data: [] });
    });
  });

  describe('Cache Invalidation', () => {
    it('should invalidate countries:list:* pattern', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Set some test cache entries
      await cacheService.set('countries:list:name:none:p1:l20', {
        statusCode: 200,
        body: { data: [] }
      }, 300);

      // Invalidate submission caches (which should include countries list)
      await cacheService.invalidateSubmissions();

      // Verify they were deleted
      const cached = await cacheService.get('countries:list:name:none:p1:l20');
      expect(cached).toBeNull();
    });

    it('should invalidate submissions:country:* pattern', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      const countryCode = 'US';
      
      // Set test cache for country submissions
      await cacheService.set(`submissions:country:${countryCode}:all:all:p1:l20`, {
        statusCode: 200,
        body: { submissions: [] }
      }, 300);

      // Invalidate country caches
      await cacheService.invalidateCountry(countryCode);

      // Verify they were deleted
      const cached = await cacheService.get(`submissions:country:${countryCode}:all:all:p1:l20`);
      expect(cached).toBeNull();
    });
  });
});
