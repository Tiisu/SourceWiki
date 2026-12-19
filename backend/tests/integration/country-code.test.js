/**
 * Integration Tests: Country Code Consistency
 * 
 * Tests that submissions use country codes (e.g., "GH", "NG")
 * and that filtering by country code works correctly.
 */

import { jest } from '@jest/globals';

// Replace the email service before the app loads, so the tests can see which
// emails would be sent (ES modules can't be spied on after they are imported)
const sendEmail = jest.fn().mockResolvedValue(true);
jest.unstable_mockModule('../../src/services/emailService.js', () => ({ sendEmail }));

const { default: request } = await import('supertest');
const { app } = await import('../utils/testApp.js');
const { createTestUser, generateToken } = await import('../utils/testHelpers.js');
const { default: Submission } = await import('../../src/models/Submission.js');

describe('Country Code Consistency', () => {
  let testUser;
  let authToken;

  // tests/setup.js creates the tables before the run and empties them after each test
  beforeEach(async () => {
    // Create test user (contributor)
    const user = await createTestUser({
      username: 'testuser',
      email: 'test@example.com',
      role: 'contributor',
      country: 'GH'
    });
    
    testUser = user;
    authToken = generateToken(user);
  });

  describe('POST /api/submissions', () => {
    it('should accept and store country code (not full name)', async () => {
      const submissionData = {
        url: 'https://example.com/article',
        title: 'Test Article',
        publisher: 'Test Publisher',
        country: 'GH', // Country code
        category: 'secondary'
      };

      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send(submissionData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.country).toBe('GH');

      // Verify in database
      const submission = await Submission.findByPk(response.body.submission.id);
      expect(submission.country).toBe('GH');
    });

    it('should accept two-letter country codes', async () => {
      const countryCodes = ['GH', 'NG', 'KE', 'ZA', 'US', 'GB'];

      for (const countryCode of countryCodes) {
        const response = await request(app)
          .post('/api/submissions')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            url: `https://example.com/article-${countryCode}`,
            title: `Article for ${countryCode}`,
            publisher: 'Test Publisher',
            country: countryCode,
            category: 'secondary'
          })
          .expect(201);

        expect(response.body.submission.country).toBe(countryCode);
      }
    });
  });

  describe('GET /api/submissions?country=CODE', () => {
    beforeEach(async () => {
      // Create submissions with country codes
      await Submission.bulkCreate([
        {
          url: 'https://example.com/ghana1',
          title: 'Ghana Article 1',
          publisher: 'Publisher GH',
          country: 'GH',
          category: 'secondary',
          status: 'pending',
          submitter: testUser.id
        },
        {
          url: 'https://example.com/ghana2',
          title: 'Ghana Article 2',
          publisher: 'Publisher GH',
          country: 'GH',
          category: 'primary',
          status: 'approved',
          submitter: testUser.id
        },
        {
          url: 'https://example.com/nigeria',
          title: 'Nigeria Article',
          publisher: 'Publisher NG',
          country: 'NG',
          category: 'secondary',
          status: 'pending',
          submitter: testUser.id
        },
        {
          url: 'https://example.com/kenya',
          title: 'Kenya Article',
          publisher: 'Publisher KE',
          country: 'KE',
          category: 'secondary',
          status: 'approved',
          submitter: testUser.id
        }
      ]);
    });

    it('should filter submissions by country code', async () => {
      const response = await request(app)
        .get('/api/submissions?country=GH')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions).toHaveLength(2);
      expect(response.body.submissions.every(s => s.country === 'GH')).toBe(true);
    });

    it('should return correct count for different countries', async () => {
      // Test Ghana
      let response = await request(app)
        .get('/api/submissions?country=GH')
        .expect(200);
      expect(response.body.submissions).toHaveLength(2);

      // Test Nigeria
      response = await request(app)
        .get('/api/submissions?country=NG')
        .expect(200);
      expect(response.body.submissions).toHaveLength(1);

      // Test Kenya
      response = await request(app)
        .get('/api/submissions?country=KE')
        .expect(200);
      expect(response.body.submissions).toHaveLength(1);

      // Test non-existent country
      response = await request(app)
        .get('/api/submissions?country=MZ')
        .expect(200);
      expect(response.body.submissions).toHaveLength(0);
    });

    it('should not match full country names', async () => {
      // Create submission with full name (edge case/legacy data)
      await Submission.create({
        url: 'https://example.com/legacy',
        title: 'Legacy Article',
        publisher: 'Publisher',
        country: 'Ghana', // Full name instead of code
        category: 'secondary',
        status: 'pending',
        submitter: testUser.id
      });

      // Should not match when filtering by code
      const response = await request(app)
        .get('/api/submissions?country=GH')
        .expect(200);

      // Should only get the 2 submissions with code "GH", not the one with "Ghana"
      expect(response.body.submissions).toHaveLength(2);
      expect(response.body.submissions.every(s => s.country === 'GH')).toBe(true);
    });

    it('should work with other filters', async () => {
      const response = await request(app)
        .get('/api/submissions?country=GH&status=approved')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions).toHaveLength(1);
      expect(response.body.submissions[0].country).toBe('GH');
      expect(response.body.submissions[0].status).toBe('approved');
    });
  });

  describe('Country Page Integration', () => {
    beforeEach(async () => {
      // Create submissions for Mozambique
      await Submission.bulkCreate([
        {
          url: 'https://example.com/moz1',
          title: 'Mozambique Article 1',
          publisher: 'Publisher MZ',
          country: 'MZ',
          category: 'secondary',
          status: 'approved',
          submitter: testUser.id
        },
        {
          url: 'https://example.com/moz2',
          title: 'Mozambique Article 2',
          publisher: 'Publisher MZ',
          country: 'MZ',
          category: 'primary',
          status: 'approved',
          submitter: testUser.id
        }
      ]);
    });

    it('should show correct submission count for country page', async () => {
      const response = await request(app)
        .get('/api/submissions?country=MZ')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions).toHaveLength(2);
      expect(response.body.total).toBe(2);
    });

    it('should return 0 submissions when querying by full name instead of code', async () => {
      const response = await request(app)
        .get('/api/submissions?country=Mozambique')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions).toHaveLength(0);
      expect(response.body.total).toBe(0);
    });
  });

  describe('Verifier Dashboard Integration', () => {
    let verifierUser;
    let verifierToken;

    beforeEach(async () => {
      // Create verifier for Ghana
      const verifier = await createTestUser({
        username: 'verifier',
        email: 'verifier@example.com',
        role: 'verifier',
        country: 'GH'
      });
      
      verifierUser = verifier;
      verifierToken = generateToken(verifier);

      // Create pending submissions for Ghana
      await Submission.bulkCreate([
        {
          url: 'https://example.com/pending1',
          title: 'Pending Article 1',
          publisher: 'Publisher',
          country: 'GH',
          category: 'secondary',
          status: 'pending',
          submitter: testUser.id
        },
        {
          url: 'https://example.com/pending2',
          title: 'Pending Article 2',
          publisher: 'Publisher',
          country: 'GH',
          category: 'primary',
          status: 'pending',
          submitter: testUser.id
        },
        {
          url: 'https://example.com/pending-ng',
          title: 'Pending Nigeria Article',
          publisher: 'Publisher',
          country: 'NG',
          category: 'secondary',
          status: 'pending',
          submitter: testUser.id
        }
      ]);
    });

    it('should show pending submissions for verifier country', async () => {
      const response = await request(app)
        .get('/api/submissions?country=GH&status=pending')
        .set('Authorization', `Bearer ${verifierToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions).toHaveLength(2);
      expect(response.body.submissions.every(s => s.country === 'GH')).toBe(true);
      expect(response.body.submissions.every(s => s.status === 'pending')).toBe(true);
    });

    it('should not show submissions from other countries', async () => {
      const response = await request(app)
        .get('/api/submissions?country=GH&status=pending')
        .set('Authorization', `Bearer ${verifierToken}`)
        .expect(200);

      // Should only show GH submissions, not NG
      expect(response.body.submissions.every(s => s.country === 'GH')).toBe(true);
      expect(response.body.submissions.some(s => s.country === 'NG')).toBe(false);
    });
  });

  describe('Email Routing', () => {
    // The email service is replaced at the top of this file
    const emailSpy = sendEmail;

    // These tests set verifier addresses; put the old values back afterwards so
    // they don't leak into other test files run by the same worker
    const envKeys = ['GHANA_VERIFIER_EMAIL', 'NIGERIA_VERIFIER_EMAIL', 'ADMIN_EMAIL'];
    const savedEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

    beforeEach(() => {
      sendEmail.mockClear();
    });

    afterAll(() => {
      for (const key of envKeys) {
        if (savedEnv[key] === undefined) delete process.env[key];
        else process.env[key] = savedEnv[key];
      }
    });

    it('should route Ghana submissions to Ghana verifier email', async () => {
      // Set Ghana verifier email in env
      process.env.GHANA_VERIFIER_EMAIL = 'ghana-verifier@example.com';

      await request(app)
        .post('/api/submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com/ghana-article',
          title: 'Ghana Test Article',
          publisher: 'Test Publisher',
          country: 'GH',
          category: 'secondary'
        })
        .expect(201);

      // Check that email was sent to Ghana verifier
      expect(emailSpy).toHaveBeenCalled();
      const verifierEmailCall = emailSpy.mock.calls.find(
        call => call[0] === 'ghana-verifier@example.com'
      );
      expect(verifierEmailCall).toBeDefined();
      expect(verifierEmailCall[1]).toContain('Action Required: New Submission for Ghana');
      expect(verifierEmailCall[2]).toContain('Ghana'); // Display name, not "GH"
    });

    it('should route Nigeria submissions to Nigeria verifier email', async () => {
      process.env.NIGERIA_VERIFIER_EMAIL = 'nigeria-verifier@example.com';

      await request(app)
        .post('/api/submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com/nigeria-article',
          title: 'Nigeria Test Article',
          publisher: 'Test Publisher',
          country: 'NG',
          category: 'secondary'
        })
        .expect(201);

      expect(emailSpy).toHaveBeenCalled();
      const verifierEmailCall = emailSpy.mock.calls.find(
        call => call[0] === 'nigeria-verifier@example.com'
      );
      expect(verifierEmailCall).toBeDefined();
      expect(verifierEmailCall[1]).toContain('Action Required: New Submission for Nigeria');
      expect(verifierEmailCall[2]).toContain('Nigeria'); // Display name, not "NG"
    });

    it('should fallback to admin email for countries without specific verifier', async () => {
      process.env.ADMIN_EMAIL = 'admin@example.com';

      await request(app)
        .post('/api/submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com/kenya-article',
          title: 'Kenya Test Article',
          publisher: 'Test Publisher',
          country: 'KE',
          category: 'secondary'
        })
        .expect(201);

      expect(emailSpy).toHaveBeenCalled();
      const verifierEmailCall = emailSpy.mock.calls.find(
        call => call[0] === 'admin@example.com'
      );
      expect(verifierEmailCall).toBeDefined();
      expect(verifierEmailCall[1]).toContain('Action Required: New Submission for Kenya');
    });

    it('should use country display name in email subject and body', async () => {
      process.env.GHANA_VERIFIER_EMAIL = 'ghana-verifier@example.com';

      await request(app)
        .post('/api/submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com/test',
          title: 'Test Article',
          publisher: 'Test Publisher',
          country: 'GH',
          category: 'secondary'
        })
        .expect(201);

      // Check submitter email
      const submitterEmailCall = emailSpy.mock.calls.find(
        call => call[0] === testUser.email
      );
      expect(submitterEmailCall[2]).toContain('Ghana');
      expect(submitterEmailCall[2]).not.toContain('for GH');

      // Check verifier email
      const verifierEmailCall = emailSpy.mock.calls.find(
        call => call[0] === 'ghana-verifier@example.com'
      );
      expect(verifierEmailCall[1]).toContain('Ghana');
      expect(verifierEmailCall[1]).not.toContain('GH');
      expect(verifierEmailCall[2]).toContain('Ghana');
      expect(verifierEmailCall[2]).not.toContain('for GH');
    });

    it('should send emails to both submitter and verifier', async () => {
      process.env.GHANA_VERIFIER_EMAIL = 'ghana-verifier@example.com';

      await request(app)
        .post('/api/submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com/test',
          title: 'Test Article',
          publisher: 'Test Publisher',
          country: 'GH',
          category: 'secondary'
        })
        .expect(201);

      // Should have been called twice (submitter + verifier)
      expect(emailSpy).toHaveBeenCalledTimes(2);

      // Check both recipients
      const recipients = emailSpy.mock.calls.map(call => call[0]);
      expect(recipients).toContain(testUser.email);
      expect(recipients).toContain('ghana-verifier@example.com');
    });
  });
});
