import request from 'supertest';
import { createTestApp } from '../utils/testApp.js';
import {
  createTestUser,
  createTestSubmission,
  createTestAdmin,
  createTestVerifier,
  getAuthHeader
} from '../utils/testHelpers.js';
import Submission from '../../src/models/Submission.js';
import User from '../../src/models/User.js';

describe('Verification Workflow Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('PUT /api/submissions/:id/verify', () => {
    it('should verify and approve submission with credibility rating', async () => {
      const verifier = await createTestVerifier({ country: 'Ghana' });
      const contributor = await createTestUser({ country: 'Ghana' });
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ status: 'pending', country: 'Ghana' }, contributor);

      const contributorPointsBefore = contributor.points;

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible',
          verifierNotes: 'High quality source with proper citations'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.status).toBe('approved');
      expect(response.body.submission.credibility).toBe('credible');
      expect(response.body.submission.verifierNotes).toBe('High quality source with proper citations');
      expect(response.body.submission.verifier._id).toBe(verifier._id.toString());
      expect(response.body.submission.verifiedAt).toBeDefined();

      // Verify points were awarded
      const updatedContributor = await User.findByPk(contributor._id);
      expect(updatedContributor.points).toBe(contributorPointsBefore + 25); // 25 for credible submission

      const updatedVerifier = await User.findByPk(verifier._id);
      expect(updatedVerifier.points).toBeGreaterThanOrEqual(5); // At least 5 points for verification
    });

    it('should verify and approve submission with unreliable rating', async () => {
      const verifier = await createTestVerifier();
      const contributor = await createTestUser();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ status: 'pending' }, contributor);

      const contributorPointsBefore = contributor.points;

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'unreliable',
          verifierNotes: 'Acceptable quality but needs improvement'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.status).toBe('approved');
      expect(response.body.submission.credibility).toBe('unreliable');

      // Verify points (10 for unreliable)
      const updatedContributor = await User.findByPk(contributor._id);
      expect(updatedContributor.points).toBe(contributorPointsBefore + 10);
    });

    it('should reject submission without credibility rating', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'rejected',
          verifierNotes: 'Does not meet quality standards'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.status).toBe('rejected');
      expect(response.body.submission.credibility).toBeNull();
      expect(response.body.submission.verifierNotes).toBe('Does not meet quality standards');
    });

    it('should return 400 when approving without credibility rating', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved'
          // Missing credibility
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Credibility rating is required');
    });

    it('should return 400 when submission is already verified', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({
        status: 'approved',
        credibility: 'credible',
        verifier: verifier._id,
        verifiedAt: new Date()
      });

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already been verified');
    });

    it('should return 403 when non-verifier attempts to verify', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should allow admin to verify submission', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible',
          verifierNotes: 'Verified by admin'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.status).toBe('approved');
      expect(response.body.submission.verifier._id).toBe(admin._id.toString());
    });

    it('should return 401 when not authenticated', async () => {
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should return 404 for non-existent submission', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const fakeId = '507f1f77bcf86cd799439011';

      const response = await request(app)
        .put(`/api/submissions/${fakeId}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/submissions/pending/country', () => {
    it('should get pending submissions for verifier\'s country', async () => {
      const verifier = await createTestVerifier({ country: 'Ghana' });
      const authHeader = getAuthHeader(verifier);

      // Create pending submissions in Ghana
      await createTestSubmission({ country: 'Ghana', status: 'pending' });
      await createTestSubmission({ country: 'Ghana', status: 'pending' });

      // Create approved submission in Ghana (should not appear)
      await createTestSubmission({ country: 'Ghana', status: 'approved', credibility: 'credible' });

      // Create pending submission in different country (should not appear)
      await createTestSubmission({ country: 'Nigeria', status: 'pending' });

      const response = await request(app)
        .get('/api/submissions/pending/country')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions.length).toBe(2);
      response.body.submissions.forEach(submission => {
        expect(submission.country).toBe('Ghana');
        expect(submission.status).toBe('pending');
      });
    });

    it('should return empty array when no pending submissions exist', async () => {
      const verifier = await createTestVerifier({ country: 'Kenya' });
      const authHeader = getAuthHeader(verifier);

      const response = await request(app)
        .get('/api/submissions/pending/country')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions).toEqual([]);
    });

    it('should return 403 when non-verifier attempts access', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);

      const response = await request(app)
        .get('/api/submissions/pending/country')
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should allow admin to view pending submissions', async () => {
      const admin = await createTestAdmin({ country: 'Ghana' });
      const authHeader = getAuthHeader(admin);

      await createTestSubmission({ country: 'Ghana', status: 'pending' });

      const response = await request(app)
        .get('/api/submissions/pending/country')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions.length).toBeGreaterThanOrEqual(1);
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .get('/api/submissions/pending/country')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Verification Workflow - Edge Cases', () => {
    it('should handle multiple verifiers attempting to verify same submission', async () => {
      const verifier1 = await createTestVerifier({ country: 'Ghana' });
      const verifier2 = await createTestVerifier({ country: 'Ghana' });
      const submission = await createTestSubmission({ status: 'pending', country: 'Ghana' });

      // First verifier verifies the submission
      await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', getAuthHeader(verifier1))
        .send({
          status: 'approved',
          credibility: 'credible',
          verifierNotes: 'First verification'
        })
        .expect(200);

      // Second verifier attempts to verify the same submission
      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', getAuthHeader(verifier2))
        .send({
          status: 'approved',
          credibility: 'credible',
          verifierNotes: 'Second verification attempt'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already been verified');
    });

    it('should validate status values', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'invalid-status',
          credibility: 'credible'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should include verifier and submitter info in response', async () => {
      const verifier = await createTestVerifier({ username: 'verifier1', country: 'Ghana' });
      const contributor = await createTestUser({ username: 'contributor1', country: 'Ghana' });
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ status: 'pending' }, contributor);

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(200);

      expect(response.body.submission.submitter).toBeDefined();
      expect(response.body.submission.submitter.username).toBe('contributor1');
      expect(response.body.submission.submitter.country).toBe('Ghana');
      
      expect(response.body.submission.verifier).toBeDefined();
      expect(response.body.submission.verifier.username).toBe('verifier1');
      expect(response.body.submission.verifier.country).toBe('Ghana');
    });
  });
});
