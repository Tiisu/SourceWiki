import request from 'supertest';
import { createTestApp } from '../utils/testApp.js';
import {
  createTestUser,
  createTestSubmission,
  createTestAdmin,
  createTestVerifier,
  getAuthHeader,
  seedTestData
} from '../utils/testHelpers.js';
import CountryStats from '../../src/models/CountryStats.js';

describe('Reports API Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('GET /api/reports/overview', () => {
    it('should get overview report when verifier authenticated', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      // Seed data for the report
      await seedTestData({ submissions: 10, users: 5 });

      const response = await request(app)
        .get('/api/reports/overview')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body).toHaveProperty('period');
      expect(response.body.period).toHaveProperty('startDate');
      expect(response.body.period).toHaveProperty('endDate');
      
      expect(response.body).toHaveProperty('summary');
      expect(response.body.summary).toHaveProperty('totalSubmissions');
      expect(response.body.summary).toHaveProperty('approvedSubmissions');
      expect(response.body.summary).toHaveProperty('rejectedSubmissions');
      expect(response.body.summary).toHaveProperty('pendingSubmissions');
      expect(response.body.summary).toHaveProperty('newUsers');
      expect(response.body.summary).toHaveProperty('activeCountries');
      expect(response.body.summary).toHaveProperty('approvalRate');

      expect(response.body).toHaveProperty('breakdown');
      expect(response.body.breakdown).toHaveProperty('byCategory');
      expect(response.body.breakdown).toHaveProperty('byCountry');
      expect(response.body.breakdown).toHaveProperty('topContributors');
      expect(response.body.breakdown).toHaveProperty('verificationSpeed');

      expect(response.body).toHaveProperty('generated');
    });

    it('should get overview report when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await seedTestData({ submissions: 5 });

      const response = await request(app)
        .get('/api/reports/overview')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.summary).toBeDefined();
      expect(response.body.summary.totalSubmissions).toBeGreaterThanOrEqual(5);
    });

    it('should filter overview by date range', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      const startDate = new Date('2024-01-01').toISOString();
      const endDate = new Date('2024-12-31').toISOString();

      const response = await request(app)
        .get(`/api/reports/overview?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.period.startDate).toBe(startDate);
      expect(response.body.period.endDate).toBe(endDate);
    });

    it('should filter overview by country', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      await createTestSubmission({ country: 'Ghana' });
      await createTestSubmission({ country: 'Nigeria' });

      const response = await request(app)
        .get('/api/reports/overview?country=Ghana')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.period.country).toBe('Ghana');
    });

    it('should include top contributors with user details', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      const contributor = await createTestUser({ username: 'topcontributor', country: 'Kenya' });
      
      // Create multiple approved submissions for this contributor
      for (let i = 0; i < 5; i++) {
        await createTestSubmission({
          status: 'approved',
          credibility: 'credible'
        }, contributor);
      }

      const response = await request(app)
        .get('/api/reports/overview')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.breakdown.topContributors).toBeDefined();
      expect(Array.isArray(response.body.breakdown.topContributors)).toBe(true);

      if (response.body.breakdown.topContributors.length > 0) {
        const topContributor = response.body.breakdown.topContributors[0];
        expect(topContributor).toHaveProperty('_id');
        expect(topContributor).toHaveProperty('submissions');
        expect(topContributor).toHaveProperty('approved');
      }
    });

    it('should include verification speed metrics', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      // Create verified submission
      const submission = await createTestSubmission({
        status: 'approved',
        credibility: 'credible',
        verifier: verifier._id,
        verifiedAt: new Date()
      });

      const response = await request(app)
        .get('/api/reports/overview')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.breakdown.verificationSpeed).toBeDefined();
      expect(response.body.breakdown.verificationSpeed).toHaveProperty('avgDays');
      expect(response.body.breakdown.verificationSpeed).toHaveProperty('minDays');
      expect(response.body.breakdown.verificationSpeed).toHaveProperty('maxDays');
      expect(response.body.breakdown.verificationSpeed).toHaveProperty('totalProcessed');
    });

    it('should return 403 when contributor attempts access', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);

      const response = await request(app)
        .get('/api/reports/overview')
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .get('/api/reports/overview')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/reports/country/:country', () => {
    it('should get country report when verifier authenticated', async () => {
      const verifier = await createTestVerifier({ country: 'Ghana' });
      const authHeader = getAuthHeader(verifier);

      // Create country stats
      await CountryStats.create({
        countryCode: 'GH',
        countryName: 'Ghana',
        totalSubmissions: 10,
        approvedSubmissions: 5
      });

      // Create submissions for Ghana
      await createTestSubmission({ country: 'GH', status: 'approved', credibility: 'credible' });
      await createTestSubmission({ country: 'GH', status: 'pending' });

      const response = await request(app)
        .get('/api/reports/country/GH')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body).toHaveProperty('country');
      expect(response.body.country.code).toBe('GH');
      expect(response.body.country.name).toBe('Ghana');

      expect(response.body).toHaveProperty('period');
      expect(response.body.period).toHaveProperty('startDate');
      expect(response.body.period).toHaveProperty('endDate');

      expect(response.body).toHaveProperty('summary');
      expect(response.body.summary).toHaveProperty('totalSubmissions');
      expect(response.body.summary).toHaveProperty('approvedSubmissions');
      expect(response.body.summary).toHaveProperty('rejectedSubmissions');
      expect(response.body.summary).toHaveProperty('pendingSubmissions');
      expect(response.body.summary).toHaveProperty('contributors');
      expect(response.body.summary).toHaveProperty('verifiers');
      expect(response.body.summary).toHaveProperty('approvalRate');

      expect(response.body).toHaveProperty('breakdown');
      expect(response.body.breakdown).toHaveProperty('byCategory');
      expect(response.body.breakdown).toHaveProperty('timeline');

      expect(response.body).toHaveProperty('currentStats');
      expect(response.body).toHaveProperty('generated');
    });

    it('should filter country report by date range', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      await CountryStats.create({ countryCode: 'NG', countryName: 'Nigeria' });

      const startDate = new Date('2024-01-01').toISOString();
      const endDate = new Date('2024-12-31').toISOString();

      const response = await request(app)
        .get(`/api/reports/country/NG?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.period.startDate).toBe(startDate);
      expect(response.body.period.endDate).toBe(endDate);
    });

    it('should include timeline data', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      await CountryStats.create({ countryCode: 'KE', countryName: 'Kenya' });
      
      // Create submissions over time
      await createTestSubmission({ country: 'KE' });
      await createTestSubmission({ country: 'KE' });

      const response = await request(app)
        .get('/api/reports/country/KE')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.breakdown.timeline).toBeDefined();
      expect(Array.isArray(response.body.breakdown.timeline)).toBe(true);
    });

    it('should include category breakdown', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      await CountryStats.create({ countryCode: 'TZ', countryName: 'Tanzania' });
      
      await createTestSubmission({ country: 'TZ', category: 'primary' });
      await createTestSubmission({ country: 'TZ', category: 'secondary' });

      const response = await request(app)
        .get('/api/reports/country/TZ')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.breakdown.byCategory).toBeDefined();
      expect(Array.isArray(response.body.breakdown.byCategory)).toBe(true);
    });

    it('should return 404 for non-existent country', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      const response = await request(app)
        .get('/api/reports/country/XX')
        .set('Authorization', authHeader)
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 400 when country code is missing', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      const response = await request(app)
        .get('/api/reports/country/')
        .set('Authorization', authHeader)
        .expect(404); // Route not found

      expect(response.body.success).toBe(false);
    });

    it('should return 403 when contributor attempts access', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);

      await CountryStats.create({ countryCode: 'UG', countryName: 'Uganda' });

      const response = await request(app)
        .get('/api/reports/country/UG')
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 when not authenticated', async () => {
      await CountryStats.create({ countryCode: 'RW', countryName: 'Rwanda' });

      const response = await request(app)
        .get('/api/reports/country/RW')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/reports/user/:userId', () => {
    it('should get user report when verifier authenticated', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const user = await createTestUser({ username: 'reportuser', country: 'Ghana', points: 50 });

      // Create submissions for this user
      await createTestSubmission({ status: 'approved', credibility: 'credible' }, user);
      await createTestSubmission({ status: 'pending' }, user);
      await createTestSubmission({ status: 'rejected' }, user);

      const response = await request(app)
        .get(`/api/reports/user/${user._id}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user.id).toBe(user._id.toString());
      expect(response.body.user.username).toBe('reportuser');
      expect(response.body.user.country).toBe('Ghana');
      expect(response.body.user.role).toBe('contributor');
      expect(response.body.user.points).toBe(50);
      expect(response.body.user).toHaveProperty('joinDate');
      expect(response.body.user).toHaveProperty('badges');

      expect(response.body).toHaveProperty('period');
      expect(response.body.period).toHaveProperty('startDate');
      expect(response.body.period).toHaveProperty('endDate');

      expect(response.body).toHaveProperty('summary');
      expect(response.body.summary).toHaveProperty('totalSubmissions');
      expect(response.body.summary).toHaveProperty('approvedSubmissions');
      expect(response.body.summary).toHaveProperty('rejectedSubmissions');
      expect(response.body.summary).toHaveProperty('pendingSubmissions');
      expect(response.body.summary).toHaveProperty('approvalRate');

      expect(response.body).toHaveProperty('breakdown');
      expect(response.body.breakdown).toHaveProperty('byCategory');
      expect(response.body.breakdown).toHaveProperty('timeline');

      expect(response.body).toHaveProperty('generated');
    });

    it('should filter user report by date range', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const user = await createTestUser();

      const startDate = new Date('2024-01-01').toISOString();
      const endDate = new Date('2024-12-31').toISOString();

      const response = await request(app)
        .get(`/api/reports/user/${user._id}?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.period.startDate).toBe(startDate);
      expect(response.body.period.endDate).toBe(endDate);
    });

    it('should include timeline data', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const user = await createTestUser();

      // Create submissions over time
      await createTestSubmission({}, user);
      await createTestSubmission({}, user);

      const response = await request(app)
        .get(`/api/reports/user/${user._id}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.breakdown.timeline).toBeDefined();
      expect(Array.isArray(response.body.breakdown.timeline)).toBe(true);
    });

    it('should include category breakdown', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const user = await createTestUser();

      await createTestSubmission({ category: 'primary' }, user);
      await createTestSubmission({ category: 'secondary' }, user);

      const response = await request(app)
        .get(`/api/reports/user/${user._id}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.breakdown.byCategory).toBeDefined();
      expect(Array.isArray(response.body.breakdown.byCategory)).toBe(true);
    });

    it('should calculate approval rate correctly', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const user = await createTestUser();

      // Create 2 approved, 1 rejected (approval rate = 66%)
      await createTestSubmission({ status: 'approved', credibility: 'credible' }, user);
      await createTestSubmission({ status: 'approved', credibility: 'credible' }, user);
      await createTestSubmission({ status: 'rejected' }, user);

      const response = await request(app)
        .get(`/api/reports/user/${user._id}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.summary.totalSubmissions).toBe(3);
      expect(response.body.summary.approvedSubmissions).toBe(2);
      expect(response.body.summary.rejectedSubmissions).toBe(1);
      expect(response.body.summary.approvalRate).toBe(67); // Rounded
    });

    it('should return 404 for non-existent user', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const fakeUserId = '507f1f77bcf86cd799439011';

      const response = await request(app)
        .get(`/api/reports/user/${fakeUserId}`)
        .set('Authorization', authHeader)
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when contributor attempts access', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const otherUser = await createTestUser();
      const authHeader = getAuthHeader(contributor);

      const response = await request(app)
        .get(`/api/reports/user/${otherUser._id}`)
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 when not authenticated', async () => {
      const user = await createTestUser();

      const response = await request(app)
        .get(`/api/reports/user/${user._id}`)
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should allow admin to view any user report', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const user = await createTestUser();

      await createTestSubmission({}, user);

      const response = await request(app)
        .get(`/api/reports/user/${user._id}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.user.id).toBe(user._id.toString());
    });
  });
});
