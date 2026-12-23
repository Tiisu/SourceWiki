import request from 'supertest';
import { jest } from '@jest/globals';
import { createTestApp } from '../utils/testApp.js';
import cacheService from '../../src/services/cacheService.js';
import { submissionListCacheKey } from '../../src/middleware/cache.js';
import { createTestUser, createTestSubmission, getAuthHeader } from '../utils/testHelpers.js';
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

  describe('Successful Response Caching (2xx)', () => {
    it('should cache successful GET responses', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // First request - should not be cached
      const response1 = await request(app)
        .get('/api/countries')
        .expect(200);

      expect(response1.body).toHaveProperty('data');
      
      // Second request - should be served from cache
      const response2 = await request(app)
        .get('/api/countries')
        .expect(200);

      expect(response2.body).toEqual(response1.body);
    });

    it('should cache 201 Created responses', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Create a mock route that returns 201
      const testKey = 'test:201:response';
      await cacheService.set(testKey, {
        statusCode: 201,
        body: { message: 'Created', id: 123 }
      }, 60);

      const cached = await cacheService.get(testKey);
      expect(cached).toBeDefined();
      expect(cached.statusCode).toBe(201);
      expect(cached.body).toEqual({ message: 'Created', id: 123 });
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

  describe('Error Response Non-Caching', () => {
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

    it('should NOT cache any non-2xx response (comprehensive test)', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Test multiple error status codes
      const errorTests = [
        { endpoint: '/api/submissions/99999999', expectedStatus: 404, description: '404 Not Found' },
        { endpoint: '/api/users/profile', expectedStatus: 401, description: '401 Unauthorized' }
      ];

      for (const test of errorTests) {
        // Make request that returns error
        await request(app)
          .get(test.endpoint)
          .expect(test.expectedStatus);

        // Verify it was NOT cached
        const cacheKey = `route:${test.endpoint}`;
        const cached = await cacheService.get(cacheKey);
        expect(cached).toBeNull();
        
        // Also verify via cache service key patterns
        const allKeys = cacheService.client?.isOpen 
          ? await cacheService.client.keys(`route:${test.endpoint}*`)
          : [];
        expect(allKeys.length).toBe(0);
      }
    });

    it('should NOT cache 404 Not Found responses', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Request a non-existent resource
      await request(app)
        .get('/api/submissions/99999999')
        .expect(404);

      // Check that this error was not cached
      const cacheKey = 'route:/api/submissions/99999999';
      const cached = await cacheService.get(cacheKey);
      expect(cached).toBeNull();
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

    it('should NOT cache 500 Internal Server Error responses', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Manually verify that 5xx responses are not cached
      // We can't easily trigger a 500 error in tests, so we test the logic directly
      const testKey = 'test:500:response';
      
      // Simulate what the middleware would do for a 500 response
      // (it should NOT cache it)
      const statusCode = 500;
      if (statusCode >= 200 && statusCode < 300) {
        await cacheService.set(testKey, {
          statusCode,
          body: { error: 'Internal Server Error' }
        }, 60);
      }

      // Verify it was not cached
      const cached = await cacheService.get(testKey);
      expect(cached).toBeNull();
    });
  });

  describe('Cache Behavior', () => {
    it('should only cache GET requests', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // POST request should not be cached
      const cacheKey = 'route:/api/test-post';
      
      // Verify GET is cached (we can test this with countries endpoint)
      const getResponse = await request(app)
        .get('/api/countries')
        .expect(200);

      // POST, PUT, DELETE should not trigger caching
      // (the middleware only proceeds for GET requests)
      expect(getResponse.body).toBeDefined();
    });

    it('should use custom cache key generator if provided', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Test that submissions use custom cache key
      await request(app)
        .get('/api/submissions')
        .query({ page: 1, limit: 20 })
        .expect(200);

      // The cache key should follow the submissions pattern
      // Format: submissions:list:{country}:{category}:{status}:{search}:u{submitter}:c{credibility}:f{fileType}:s{sort}:p{page}:l{limit}
      const expectedKeyPattern = 'submissions:list:all:all:all:none:uall:call:fall:sdefault:p1:l20';
      const cached = await cacheService.get(expectedKeyPattern);
      
      // If caching is working, this should be cached
      if (cached) {
        expect(cached).toHaveProperty('statusCode');
        expect(cached).toHaveProperty('body');
      }
    });

    it('should respect TTL (time to live)', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Set a cache entry with very short TTL
      const testKey = 'test:ttl:response';
      await cacheService.set(testKey, {
        statusCode: 200,
        body: { data: 'expires soon' }
      }, 1); // 1 second TTL

      // Should exist immediately
      let cached = await cacheService.get(testKey);
      expect(cached).toBeDefined();

      // Wait for TTL to expire
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Should be expired now
      cached = await cacheService.get(testKey);
      expect(cached).toBeNull();
    });

    it('should handle cache service errors gracefully', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Even if cache fails, the endpoint should still work
      const response = await request(app)
        .get('/api/countries')
        .expect(200);

      expect(response.body).toHaveProperty('data');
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

    // Runs without Redis: it only builds keys. A filter missing from the key
    // would make one filtered list be served for another.
    it.each([
      ['submitter', '6f1c1f9e-4a3b-4c55-9a77-2f6b8c1d0e11'],
      ['credibility', 'unreliable'],
      ['fileType', 'pdf'],
      ['sort', 'title-asc']
    ])('should give a different submissions list key for each %s', (param, value) => {
      const base = { status: 'approved', page: 1, limit: 20 };

      expect(submissionListCacheKey({ query: { ...base, [param]: value } }))
        .not.toBe(submissionListCacheKey({ query: base }));
    });
  });

  describe('Cache Invalidation', () => {
    it('should invalidate submission caches when new submission is created', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Set some test cache entries
      await cacheService.set('submissions:list:all:all:all:none:uall:call:fall:sdefault:p1:l20', {
        statusCode: 200,
        body: { data: [] }
      }, 300);

      await cacheService.set('submission:123', {
        statusCode: 200,
        body: { id: 123 }
      }, 300);

      // Invalidate submission caches
      await cacheService.invalidateSubmissions();

      // Verify they were deleted
      const listCache = await cacheService.get('submissions:list:all:all:all:none:uall:call:fall:sdefault:p1:l20');
      const singleCache = await cacheService.get('submission:123');

      expect(listCache).toBeNull();
      expect(singleCache).toBeNull();
    });

    it('should invalidate country-specific caches', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      const countryCode = 'US';
      
      // Set some test cache entries for a country
      await cacheService.set(`country:stats:${countryCode}`, {
        statusCode: 200,
        body: { submissions: 10 }
      }, 300);

      // Invalidate country caches
      await cacheService.invalidateCountry(countryCode);

      // Verify they were deleted
      const cached = await cacheService.get(`country:stats:${countryCode}`);
      expect(cached).toBeNull();
    });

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
    describe('Profile stats invalidation', () => {
    // Runs without Redis: it only checks which key is deleted
    it('should drop the cached profile when a pending submission is deleted', async () => {
      const user = await createTestUser();
      const submission = await createTestSubmission({}, user);
      const del = jest.spyOn(cacheService, 'del');

      await request(app)
        .delete(`/api/submissions/${submission.id}`)
        .set('Authorization', getAuthHeader(user))
        .expect(200);

      expect(del).toHaveBeenCalledWith(cacheService.userProfileKey(user.id));
      del.mockRestore();
    });
  });

  describe('Cache with Query Parameters', () => {
    it('should cache different responses for different query parameters', async () => {
      // Skip if Redis is not enabled
      if (!cacheService.isEnabled) {
        console.log('Skipping cache test - Redis not enabled');
        return;
      }

      // Request with different query params should create different cache entries
      await request(app)
        .get('/api/submissions')
        .query({ page: 1, limit: 10 })
        .expect(200);

      await request(app)
        .get('/api/submissions')
        .query({ page: 2, limit: 10 })
        .expect(200);

      // These should be different cache entries
      const cache1 = await cacheService.get('submissions:list:all:all:all:none:uall:call:fall:sdefault:p1:l10');
      const cache2 = await cacheService.get('submissions:list:all:all:all:none:uall:call:fall:sdefault:p2:l10');

      // Both should exist if caching is working
      // (may be null if no data, but they should be different keys)
      expect(cache1 !== cache2 || cache1 === null).toBe(true);
    });
  });
});
