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
import User from '../../src/models/User.js';
import Submission from '../../src/models/Submission.js';

describe('Admin API Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('GET /api/admin/dashboard', () => {
    it('should get admin dashboard when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      // Seed data for dashboard
      await seedTestData({ submissions: 10, users: 5, verifiers: 2 });

      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body).toHaveProperty('globalStats');
      expect(response.body.globalStats).toHaveProperty('totalUsers');
      expect(response.body.globalStats).toHaveProperty('totalSubmissions');
      expect(response.body.globalStats).toHaveProperty('usersByRole');
      expect(response.body.globalStats).toHaveProperty('submissionsByStatus');

      expect(response.body).toHaveProperty('charts');
      expect(response.body.charts).toHaveProperty('submissionsByCountry');
      expect(response.body.charts).toHaveProperty('topCountries');

      expect(response.body).toHaveProperty('recentActivity');
      expect(Array.isArray(response.body.recentActivity)).toBe(true);
    });

    it('should return 403 when non-admin attempts access', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/admin/analytics', () => {
    it('should get analytics when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await seedTestData({ submissions: 15, users: 10 });

      const response = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body).toHaveProperty('period');
      expect(response.body).toHaveProperty('trends');
      expect(response.body).toHaveProperty('generated');
    });

    it('should filter analytics by date range', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      const startDate = '2024-01-01';
      const endDate = '2024-12-31';

      const response = await request(app)
        .get(`/api/admin/analytics?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body).toHaveProperty('period');
      expect(response.body).toHaveProperty('generated');
    });

    it('should return 403 when non-admin attempts access', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);

      const response = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/admin/users', () => {
    it('should get all users when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await seedTestData({ users: 5 });

      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body).toHaveProperty('users');
      expect(response.body.users.length).toBeGreaterThanOrEqual(5);
      expect(response.body).toHaveProperty('pagination');
    });

    it('should filter users by role', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await createTestVerifier({ username: 'verifier1' });
      await createTestVerifier({ username: 'verifier2' });

      const response = await request(app)
        .get('/api/admin/users?role=verifier')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.users.length).toBeGreaterThanOrEqual(2);
      response.body.users.forEach(user => {
        expect(user.role).toBe('verifier');
      });
    });

    it('should filter users by country', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await createTestUser({ country: 'Ghana' });
      await createTestUser({ country: 'Ghana' });
      await createTestUser({ country: 'Nigeria' });

      const response = await request(app)
        .get('/api/admin/users?country=Ghana')
        .set('Authorization', authHeader)
        .expect(200);

      response.body.users.forEach(user => {
        if (user.country) {
          expect(user.country).toBe('Ghana');
        }
      });
    });

    it('should search users by username or email', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await createTestUser({ username: 'searchuser', email: 'search@test.com' });

      const response = await request(app)
        .get('/api/admin/users?search=searchuser')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.users.some(u => u.username === 'searchuser')).toBe(true);
    });

    it('should paginate users', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await seedTestData({ users: 15 });

      const response = await request(app)
        .get('/api/admin/users?page=1&limit=10')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.users.length).toBeLessThanOrEqual(10);
      expect(response.body.pagination.limit).toBe(10);
      expect(response.body.pagination.current).toBe(1);
    });

    it('should return 403 when non-admin attempts access', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/admin/users/:id', () => {
    it('should update user when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const user = await createTestUser({ role: 'contributor', isActive: true, country: 'Ghana', points: 10 });

      const response = await request(app)
        .put(`/api/admin/users/${user._id}`)
        .set('Authorization', authHeader)
        .send({
          points: 50,
          isActive: false
        })
        .expect(200);

      expect(response.body.message).toContain('updated successfully');
      expect(response.body.user.points).toBe(50);
      expect(response.body.user.isActive).toBe(false);
    });

    it('should update user points', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const user = await createTestUser({ points: 50 });

      const response = await request(app)
        .put(`/api/admin/users/${user._id}`)
        .set('Authorization', authHeader)
        .send({
          points: 100
        })
        .expect(200);

      expect(response.body.user.points).toBe(100);
    });

    it('should return 404 for non-existent user', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const fakeId = '507f1f77bcf86cd799439011';

      const response = await request(app)
        .put(`/api/admin/users/${fakeId}`)
        .set('Authorization', authHeader)
        .send({
          role: 'verifier'
        })
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when non-admin attempts to update', async () => {
      const verifier = await createTestVerifier();
      const user = await createTestUser();
      const authHeader = getAuthHeader(verifier);

      const response = await request(app)
        .put(`/api/admin/users/${user._id}`)
        .set('Authorization', authHeader)
        .send({
          role: 'admin'
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/admin/users/:id', () => {
    it('should delete user when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const user = await createTestUser();

      const response = await request(app)
        .delete(`/api/admin/users/${user._id}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.message).toContain('deleted successfully');

      // Verify user is soft-deleted (marked as deleted/inactive, email changed)
      const deletedUser = await User.findByPk(user._id);
      // Soft delete means user still exists but is marked as deleted or has anonymized email
      if (deletedUser) {
        // Soft delete - email is anonymized
        expect(deletedUser.email).toContain('deleted');
      } else {
        // Hard delete - user is actually removed
        expect(deletedUser).toBeNull();
      }
    });

    it('should return 404 for non-existent user', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const fakeId = '507f1f77bcf86cd799439011';

      const response = await request(app)
        .delete(`/api/admin/users/${fakeId}`)
        .set('Authorization', authHeader)
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when non-admin attempts to delete', async () => {
      const verifier = await createTestVerifier();
      const user = await createTestUser();
      const authHeader = getAuthHeader(verifier);

      const response = await request(app)
        .delete(`/api/admin/users/${user._id}`)
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/admin/submissions', () => {
    it('should get all submissions when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await seedTestData({ submissions: 10 });

      const response = await request(app)
        .get('/api/admin/submissions')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body).toHaveProperty('submissions');
      expect(response.body.submissions.length).toBeGreaterThanOrEqual(10);
      expect(response.body).toHaveProperty('pagination');
    });

    it('should filter submissions by status', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await createTestSubmission({ status: 'pending' });
      await createTestSubmission({ status: 'pending' });
      await createTestSubmission({ status: 'approved', credibility: 'credible' });

      const response = await request(app)
        .get('/api/admin/submissions?status=pending')
        .set('Authorization', authHeader)
        .expect(200);

      response.body.submissions.forEach(submission => {
        expect(submission.status).toBe('pending');
      });
    });

    it('should filter submissions by country', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await createTestSubmission({ country: 'Kenya' });
      await createTestSubmission({ country: 'Kenya' });
      await createTestSubmission({ country: 'Uganda' });

      const response = await request(app)
        .get('/api/admin/submissions?country=Kenya')
        .set('Authorization', authHeader)
        .expect(200);

      response.body.submissions.forEach(submission => {
        expect(submission.country).toBe('Kenya');
      });
    });

    it('should paginate submissions', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await seedTestData({ submissions: 20 });

      const response = await request(app)
        .get('/api/admin/submissions?page=1&limit=10')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.submissions.length).toBeLessThanOrEqual(10);
      expect(response.body.pagination.limit).toBe(10);
    });

    it('should return 403 when non-admin attempts access', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);

      const response = await request(app)
        .get('/api/admin/submissions')
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/admin/submissions/:id/override', () => {
    it('should override submission status when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/admin/submissions/${submission._id}/override`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible',
          adminNotes: 'Admin override - meets criteria'
        })
        .expect(200);

      expect(response.body.message).toContain('override successful');
      expect(response.body.submission.status).toBe('approved');
      expect(response.body.submission.credibility).toBe('credible');
      expect(response.body.submission.verifierNotes).toBe('Admin override - meets criteria');
    });

    it('should allow admin to override already verified submission', async () => {
      const admin = await createTestAdmin();
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(admin);
      const submission = await createTestSubmission({
        status: 'approved',
        credibility: 'credible',
        verifier: verifier._id,
        verifiedAt: new Date()
      });

      const response = await request(app)
        .put(`/api/admin/submissions/${submission._id}/override`)
        .set('Authorization', authHeader)
        .send({
          status: 'rejected',
          adminNotes: 'Admin override - policy violation'
        })
        .expect(200);

      expect(response.body.submission.status).toBe('rejected');
    });

    it('should return 404 for non-existent submission', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const fakeId = '507f1f77bcf86cd799439011';

      const response = await request(app)
        .put(`/api/admin/submissions/${fakeId}/override`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when non-admin attempts override', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/admin/submissions/${submission._id}/override`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/admin/submissions/:id', () => {
    it('should delete submission when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const submission = await createTestSubmission();

      const response = await request(app)
        .delete(`/api/admin/submissions/${submission._id}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.message).toContain('deleted successfully');

      // Verify submission is deleted
      const deletedSubmission = await Submission.findByPk(submission._id);
      expect(deletedSubmission).toBeNull();
    });

    it('should return 404 for non-existent submission', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const fakeId = '507f1f77bcf86cd799439011';

      const response = await request(app)
        .delete(`/api/admin/submissions/${fakeId}`)
        .set('Authorization', authHeader)
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when non-admin attempts to delete', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission();

      const response = await request(app)
        .delete(`/api/admin/submissions/${submission._id}`)
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Admin Authorization', () => {
    it('should deny access to all admin routes for contributors', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);

      const routes = [
        { method: 'get', path: '/api/admin/dashboard' },
        { method: 'get', path: '/api/admin/analytics' },
        { method: 'get', path: '/api/admin/users' },
        { method: 'get', path: '/api/admin/submissions' }
      ];

      for (const route of routes) {
        const response = await request(app)
          [route.method](route.path)
          .set('Authorization', authHeader)
          .expect(403);

        expect(response.body.success).toBe(false);
      }
    });

    it('should deny access to all admin routes when unauthenticated', async () => {
      const routes = [
        { method: 'get', path: '/api/admin/dashboard' },
        { method: 'get', path: '/api/admin/analytics' },
        { method: 'get', path: '/api/admin/users' },
        { method: 'get', path: '/api/admin/submissions' }
      ];

      for (const route of routes) {
        const response = await request(app)
          [route.method](route.path)
          .expect(401);

        expect(response.body.success).toBe(false);
      }
    });
  });
});
