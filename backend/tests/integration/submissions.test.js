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
import Submission from '../../src/models/Submission.js';
import { ErrorCodes } from '../../src/utils/errorCodes.js';

describe('Submissions API Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('POST /api/submissions', () => {
    it('should create a new submission when authenticated', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const submissionData = {
        url: 'https://example.com/article',
        title: 'Test Article',
        publisher: 'Test Publisher',
        country: 'Ghana',
        category: 'secondary'
      };

      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send(submissionData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.url).toBe(submissionData.url);
      expect(response.body.submission.title).toBe(submissionData.title);
      expect(response.body.submission.status).toBe('pending');
      expect(response.body.submission.submitter._id).toBe(user._id.toString());
    });

    it('should reject duplicate URLs (exact match)', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const submissionData = {
        url: 'https://example.com/unique-article',
        title: 'Original Article',
        publisher: 'Test Publisher',
        country: 'Ghana',
        category: 'secondary'
      };

      // First submission
      await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send(submissionData)
        .expect(201);

      // Duplicate submission
      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          ...submissionData,
          title: 'Different Title'
        })
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already been submitted');
      expect(response.body.errorCode).toBe(ErrorCodes.DUPLICATE_SUBMISSION);
      expect(response.body.existingSubmission).toBeDefined();
      expect(response.body.existingSubmission.url).toBe(submissionData.url);
    });

    it('should reject duplicate URLs with different case in domain', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // First submission with lowercase domain
      await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article',
          title: 'Original',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(201);

      // Duplicate with uppercase domain
      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://EXAMPLE.COM/article',
          title: 'Different Title',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.errorCode).toBe(ErrorCodes.DUPLICATE_SUBMISSION);
    });

    it('should reject duplicate URLs with trailing slashes', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // First submission without trailing slash
      await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article',
          title: 'Original',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(201);

      // Duplicate with trailing slash
      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article/',
          title: 'Different Title',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(409);

      expect(response.body.errorCode).toBe(ErrorCodes.DUPLICATE_SUBMISSION);
    });

    it('should reject duplicate URLs with tracking parameters', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // First submission without tracking
      await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article',
          title: 'Original',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(201);

      // Duplicate with tracking parameters
      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article?utm_source=facebook&utm_campaign=share&fbclid=abc123',
          title: 'Different Title',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(409);

      expect(response.body.errorCode).toBe(ErrorCodes.DUPLICATE_SUBMISSION);
    });

    it('should allow duplicate URLs if the original was rejected', async () => {
      const user = await createTestUser();
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(user);

      const submissionData = {
        url: 'https://example.com/resubmit-article',
        title: 'Article',
        publisher: 'Publisher',
        country: 'Ghana',
        category: 'secondary'
      };

      // Create and reject the first submission
      const firstSubmission = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send(submissionData)
        .expect(201);

      await request(app)
        .put(`/api/submissions/${firstSubmission.body.submission._id}/verify`)
        .set('Authorization', getAuthHeader(verifier))
        .send({
          status: 'rejected',
          verifierNotes: 'Not credible'
        })
        .expect(200);

      // Resubmit should be allowed
      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send(submissionData)
        .expect(201);

      expect(response.body.success).toBe(true);
    });

    it('should not reject URLs with different query parameters', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // First submission with page=1
      await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article?page=1',
          title: 'Article Page 1',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(201);

      // Different page parameter should be allowed
      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article?page=2',
          title: 'Article Page 2',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(201);

      expect(response.body.success).toBe(true);
    });

    it('should not reject URLs with different paths', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // First article
      await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article1',
          title: 'Article 1',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(201);

      // Different article should be allowed
      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article2',
          title: 'Article 2',
          publisher: 'Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(201);

      expect(response.body.success).toBe(true);
    });

    it('should include existing submission details in duplicate error', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const originalData = {
        url: 'https://example.com/detailed-article',
        title: 'Detailed Article Title',
        publisher: 'Publisher',
        country: 'Ghana',
        category: 'secondary'
      };

      // Create original
      const original = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send(originalData)
        .expect(201);

      // Try to submit duplicate
      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          ...originalData,
          title: 'Different Title'
        })
        .expect(409);

      expect(response.body.existingSubmission).toMatchObject({
        id: original.body.submission._id,
        title: originalData.title,
        status: 'pending',
        url: originalData.url,
        submitter: user.username
      });
      expect(response.body.existingSubmission.createdAt).toBeDefined();
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .post('/api/submissions')
        .send({
          url: 'https://example.com/article',
          title: 'Test Article',
          publisher: 'Test Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should return 403 when verifier tries to submit', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);

      const submissionData = {
        url: 'https://example.com/article',
        title: 'Test Article',
        publisher: 'Test Publisher',
        country: 'Ghana',
        category: 'secondary'
      };

      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send(submissionData)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Verifiers and admins cannot submit sources');
    });

    it('should return 403 when admin tries to submit', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      const submissionData = {
        url: 'https://example.com/article',
        title: 'Test Article',
        publisher: 'Test Publisher',
        country: 'Ghana',
        category: 'secondary'
      };

      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send(submissionData)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Verifiers and admins cannot submit sources');
    });

    it('should return 400 for invalid URL format', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'not-a-valid-url',
          title: 'Test Article',
          publisher: 'Test Publisher',
          country: 'Ghana',
          category: 'secondary'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      // The validator middleware catches this before our controller
      expect(response.body.message || response.body.errors).toBeDefined();
    });

    it('should return 400 for missing required fields', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article'
          // Missing title, publisher, country, category
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should return 400 for invalid category', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send({
          url: 'https://example.com/article',
          title: 'Test Article',
          publisher: 'Test Publisher',
          country: 'Ghana',
          category: 'invalid-category'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/submissions', () => {
    it('should get all submissions (public)', async () => {
      const { submissions } = await seedTestData({ submissions: 3 });

      const response = await request(app)
        .get('/api/submissions')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body).toHaveProperty('submissions');
      expect(response.body.submissions.length).toBeGreaterThanOrEqual(3);
    });

    it('should filter submissions by country', async () => {
      await seedTestData({ submissions: 5 });
      const ghanaSubmission = await createTestSubmission({ country: 'Ghana' });

      const response = await request(app)
        .get('/api/submissions?country=Ghana')
        .expect(200);

      expect(response.body.success).toBe(true);
      const ghanaSubmissions = response.body.submissions.filter(
        s => s.country === 'Ghana'
      );
      expect(ghanaSubmissions.length).toBeGreaterThan(0);
    });

    it('should filter submissions by status', async () => {
      await seedTestData({ submissions: 5 });
      const approvedSubmission = await createTestSubmission({
        status: 'approved',
        credibility: 'credible'
      });

      const response = await request(app)
        .get('/api/submissions?status=approved')
        .expect(200);

      expect(response.body.success).toBe(true);
      const approvedSubmissions = response.body.submissions.filter(
        s => s.status === 'approved'
      );
      expect(approvedSubmissions.length).toBeGreaterThan(0);
    });

    it('should paginate submissions', async () => {
      await seedTestData({ submissions: 10 });

      const response = await request(app)
        .get('/api/submissions?page=1&limit=5')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions.length).toBeLessThanOrEqual(5);
      expect(response.body).toHaveProperty('page');
    });

    describe('sorting and filtering across all pages', () => {
      const day = (n) => new Date(Date.UTC(2026, 0, 1 + n));

      // 12 approved sources: source i has the i-th title and was verified on
      // day i. The PDFs and the unreliable ones are the oldest. They are created
      // in a shuffled order, so the default order (newest submitted first)
      // matches neither the date nor the title order, and puts none of the PDFs
      // or unreliable ones on the first page.
      beforeEach(async () => {
        const submitter = await createTestUser();
        const titles = [
          'apple', 'Banana', 'cherry', 'Date', 'elder', 'Fig',
          'grape', 'Honeydew', 'kiwi', 'Lemon', 'mango', 'Nectarine'
        ];
        const creationOrder = [5, 0, 9, 2, 11, 7, 1, 10, 3, 8, 4, 6];
        for (const i of creationOrder) {
          await createTestSubmission(
            {
              url: `https://example.com/source-${i}`,
              title: titles[i],
              status: 'approved',
              credibility: i < 3 ? 'unreliable' : 'credible',
              fileType: i < 2 ? 'pdf' : 'url',
              verifiedAt: day(i)
            },
            submitter
          );
        }
      });

      const list = (query) => request(app).get('/api/submissions').query({ limit: 5, ...query });

      it('should filter by file type across all pages', async () => {
        const response = await list({ fileType: 'pdf' }).expect(200);

        expect(response.body.total).toBe(2);
        expect(response.body.submissions.map((s) => s.title).sort()).toEqual(['Banana', 'apple']);
        expect(response.body.submissions.every((s) => s.fileType === 'pdf')).toBe(true);
      });

      it('should filter by credibility across all pages', async () => {
        const response = await list({ credibility: 'unreliable' }).expect(200);

        expect(response.body.total).toBe(3);
        expect(response.body.submissions.every((s) => s.credibility === 'unreliable')).toBe(true);
      });

      it('should combine filters', async () => {
        const response = await list({ credibility: 'credible', fileType: 'url' }).expect(200);

        expect(response.body.total).toBe(9);
      });

      it('should sort by verified date, newest first, across pages', async () => {
        const page1 = await list({ sort: 'date-desc', page: 1 }).expect(200);
        const page2 = await list({ sort: 'date-desc', page: 2 }).expect(200);

        const dates = [...page1.body.submissions, ...page2.body.submissions].map((s) => s.verifiedAt);
        expect(page1.body.submissions[0].title).toBe('Nectarine');
        expect(dates).toEqual([...dates].sort().reverse());
      });

      it('should sort by verified date, oldest first', async () => {
        const response = await list({ sort: 'date-asc' }).expect(200);

        expect(response.body.submissions.map((s) => s.title)).toEqual([
          'apple', 'Banana', 'cherry', 'Date', 'elder'
        ]);
      });

      it('should sort by title A-Z ignoring case', async () => {
        const response = await list({ sort: 'title-asc' }).expect(200);

        expect(response.body.submissions.map((s) => s.title)).toEqual([
          'apple', 'Banana', 'cherry', 'Date', 'elder'
        ]);
      });

      it('should sort by title Z-A, continuing on the next page', async () => {
        const response = await list({ sort: 'title-desc', page: 2 }).expect(200);

        expect(response.body.submissions.map((s) => s.title)).toEqual([
          'grape', 'Fig', 'elder', 'Date', 'cherry'
        ]);
      });

      it.each([
        ['sort', 'popular'],
        ['credibility', 'maybe'],
        ['fileType', 'video']
      ])('should return 400 for an unknown %s value', async (param, value) => {
        const response = await list({ [param]: value }).expect(400);

        expect(response.body.errors.map((e) => e.field)).toContain(param);
      });
    });
  });

  describe('GET /api/submissions/:id', () => {
    it('should get a single submission by ID (public)', async () => {
      const submission = await createTestSubmission();

      const response = await request(app)
        .get(`/api/submissions/${submission._id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission._id).toBe(submission._id.toString());
      expect(response.body.submission.title).toBe(submission.title);
    });

    it('should return 404 for non-existent submission', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .get(`/api/submissions/${fakeId}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/submissions/my/submissions', () => {
    it('should get current user\'s submissions', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // Create submissions for this user
      await createTestSubmission({}, user);
      await createTestSubmission({}, user);

      // Create submission for another user
      const otherUser = await createTestUser();
      await createTestSubmission({}, otherUser);

      const response = await request(app)
        .get('/api/submissions/my/submissions')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions.length).toBe(2);
      response.body.submissions.forEach(submission => {
        // submitter is not populated in getMySubmissions, so it's just the ObjectId
        expect(submission.submitter.toString()).toBe(user._id.toString());
      });
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .get('/api/submissions/my/submissions')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/submissions/:id', () => {
    it('should update submission when user is the submitter', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);
      const submission = await createTestSubmission({}, user);

      const response = await request(app)
        .put(`/api/submissions/${submission._id}`)
        .set('Authorization', authHeader)
        .send({
          title: 'Updated Title',
          publisher: 'Updated Publisher'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.title).toBe('Updated Title');
      expect(response.body.submission.publisher).toBe('Updated Publisher');
    });

    it('should return 403 when user is not the submitter', async () => {
      const owner = await createTestUser();
      const otherUser = await createTestUser();
      const authHeader = getAuthHeader(otherUser);
      const submission = await createTestSubmission({}, owner);

      const response = await request(app)
        .put(`/api/submissions/${submission._id}`)
        .set('Authorization', authHeader)
        .send({
          title: 'Updated Title'
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 when not authenticated', async () => {
      const submission = await createTestSubmission();

      const response = await request(app)
        .put(`/api/submissions/${submission._id}`)
        .send({
          title: 'Updated Title'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should update the category and Wikipedia article', async () => {
      const user = await createTestUser();
      const submission = await createTestSubmission({}, user);

      const response = await request(app)
        .put(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(user))
        .send({
          category: 'primary',
          wikipediaArticle: 'https://en.wikipedia.org/wiki/Accra'
        })
        .expect(200);

      expect(response.body.submission.category).toBe('primary');
      expect(response.body.submission.wikipediaArticle).toBe('https://en.wikipedia.org/wiki/Accra');
    });

    it('should clear the Wikipedia article when it is sent as null', async () => {
      const user = await createTestUser();
      const submission = await createTestSubmission(
        { wikipediaArticle: 'https://en.wikipedia.org/wiki/Accra' },
        user
      );

      await request(app)
        .put(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(user))
        .send({ wikipediaArticle: null })
        .expect(200);

      const updated = await Submission.findByPk(submission._id);
      expect(updated.wikipediaArticle).toBeNull();
    });

    it('should not change the URL or country', async () => {
      const user = await createTestUser();
      const submission = await createTestSubmission({}, user);

      await request(app)
        .put(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(user))
        .send({ title: 'Updated Title', url: 'https://other.example.com', country: 'Nigeria' })
        .expect(200);

      const updated = await Submission.findByPk(submission._id);
      expect(updated.title).toBe('Updated Title');
      expect(updated.url).toBe(submission.url);
      expect(updated.country).toBe(submission.country);
    });

    it('should return 400 when the submission has already been reviewed', async () => {
      const user = await createTestUser();
      const verifier = await createTestVerifier();
      const submission = await createTestSubmission(
        { status: 'approved', credibility: 'credible', verifier: verifier.id, verifiedAt: new Date() },
        user
      );

      const response = await request(app)
        .put(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(user))
        .send({ title: 'Updated Title' })
        .expect(400);

      expect(response.body.success).toBe(false);
      const unchanged = await Submission.findByPk(submission._id);
      expect(unchanged.title).toBe('Test Article');
    });

    it.each([
      ['an empty title', { title: '   ' }, 'title'],
      ['a title over 200 characters', { title: 'a'.repeat(201) }, 'title'],
      ['an empty publisher', { publisher: '' }, 'publisher'],
      ['an unknown category', { category: 'excellent' }, 'category'],
      ['an invalid Wikipedia article URL', { wikipediaArticle: 'not a url' }, 'wikipediaArticle']
    ])('should return 400 for %s', async (_name, body, field) => {
      const user = await createTestUser();
      const submission = await createTestSubmission({}, user);

      const response = await request(app)
        .put(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(user))
        .send(body)
        .expect(400);

      expect(response.body.errors.map((e) => e.field)).toContain(field);
      const unchanged = await Submission.findByPk(submission._id);
      expect(unchanged.title).toBe('Test Article');
    });

    it('should strip HTML from an edited title', async () => {
      const user = await createTestUser();
      const submission = await createTestSubmission({}, user);

      const response = await request(app)
        .put(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(user))
        .send({ title: 'Safe <script>alert(1)</script>title' })
        .expect(200);

      expect(response.body.submission.title).not.toContain('<script>');
    });
  });

  describe('DELETE /api/submissions/:id', () => {
    // Approved submissions must have a credibility rating
    const reviewed = (status) => (status === 'approved' ? { status, credibility: 'credible' } : { status });

    it('should delete submission when user is the submitter', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);
      const submission = await createTestSubmission({}, user);

      const response = await request(app)
        .delete(`/api/submissions/${submission._id}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify submission is deleted
      const deletedSubmission = await Submission.findByPk(submission._id);
      expect(deletedSubmission).toBeNull();
    });

    it('should return 403 when user is not the submitter', async () => {
      const owner = await createTestUser();
      const otherUser = await createTestUser();
      const authHeader = getAuthHeader(otherUser);
      const submission = await createTestSubmission({}, owner);

      const response = await request(app)
        .delete(`/api/submissions/${submission._id}`)
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it.each(['approved', 'rejected'])('should not let the submitter delete a %s submission', async (status) => {
      const user = await createTestUser();
      const submission = await createTestSubmission(reviewed(status), user);

      const response = await request(app)
        .delete(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(user))
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errorCode).toBe(ErrorCodes.SUBMISSION_LOCKED);
      expect(await Submission.findByPk(submission._id)).not.toBeNull();
    });

    it.each(['pending', 'approved', 'rejected'])('should let an admin delete a %s submission', async (status) => {
      const owner = await createTestUser();
      const admin = await createTestAdmin();
      const submission = await createTestSubmission(reviewed(status), owner);

      await request(app)
        .delete(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(admin))
        .expect(200);

      expect(await Submission.findByPk(submission._id)).toBeNull();
    });

    it('should not let a verifier delete someone else\'s submission', async () => {
      const owner = await createTestUser();
      const verifier = await createTestVerifier();
      const submission = await createTestSubmission({ status: 'pending' }, owner);

      await request(app)
        .delete(`/api/submissions/${submission._id}`)
        .set('Authorization', getAuthHeader(verifier))
        .expect(403);

      expect(await Submission.findByPk(submission._id)).not.toBeNull();
    });
  });

  describe('PUT /api/submissions/:id/verify', () => {
    it('should verify submission when user is verifier or admin', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ status: 'pending' });

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible',
          verifierNotes: 'This is a credible source'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.status).toBe('approved');
      expect(response.body.submission.credibility).toBe('credible');
      expect(response.body.submission.verifierNotes).toBe('This is a credible source');
      expect(response.body.submission.verifier._id).toBe(verifier._id.toString());
    });

    it('should return 403 when user is not verifier or admin', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);
      const submission = await createTestSubmission();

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

    it('should return 401 when not authenticated', async () => {
      const submission = await createTestSubmission();

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should award points to submitter only on approval', async () => {
      const submitter = await createTestUser({ points: 0 });
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ 
        submitter: submitter._id, 
        status: 'pending' 
      });

      // Approve with credible rating (should award 25 points)
      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'credible',
          verifierNotes: 'Credible source'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.status).toBe('approved');

      // Check submitter points were awarded
      const User = (await import('../../src/models/User.js')).default;
      const updatedSubmitter = await User.findByPk(submitter._id);
      expect(updatedSubmitter.points).toBe(25);
    });

    it('should award points for unreliable approvals', async () => {
      const submitter = await createTestUser({ points: 0 });
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ 
        submitter: submitter._id, 
        status: 'pending' 
      });

      // Approve with unreliable rating (should award 10 points)
      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'approved',
          credibility: 'unreliable',
          verifierNotes: 'Source exists but not fully credible'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.status).toBe('approved');

      // Check submitter points were awarded (10 for unreliable)
      const User = (await import('../../src/models/User.js')).default;
      const updatedSubmitter = await User.findByPk(submitter._id);
      expect(updatedSubmitter.points).toBe(10);
    });

    it('should not award points to submitter on rejection', async () => {
      const submitter = await createTestUser({ points: 0 });
      const verifier = await createTestVerifier({ points: 0 });
      const authHeader = getAuthHeader(verifier);
      const submission = await createTestSubmission({ 
        submitter: submitter._id, 
        status: 'pending' 
      });

      // Reject submission
      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', authHeader)
        .send({
          status: 'rejected',
          verifierNotes: 'Source not reliable'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submission.status).toBe('rejected');

      // Check submitter points remain at 0
      const User = (await import('../../src/models/User.js')).default;
      const updatedSubmitter = await User.findByPk(submitter._id);
      expect(updatedSubmitter.points).toBe(0);

      // Check verifier received 5 points for reviewing
      const updatedVerifier = await User.findByPk(verifier._id);
      expect(updatedVerifier.points).toBe(5);
    });

    it('should not award points on submission creation', async () => {
      const user = await createTestUser({ points: 0 });
      const authHeader = getAuthHeader(user);

      const submissionData = {
        url: 'https://example.com/article',
        title: 'Test Article',
        publisher: 'Test Publisher',
        country: 'Ghana',
        category: 'secondary'
      };

      const response = await request(app)
        .post('/api/submissions')
        .set('Authorization', authHeader)
        .send(submissionData)
        .expect(201);

      expect(response.body.success).toBe(true);

      // Check user points remain at 0 (no immediate points)
      const User = (await import('../../src/models/User.js')).default;
      const updatedUser = await User.findByPk(user._id);
      expect(updatedUser.points).toBe(0);
    });
  });

  describe('GET /api/submissions/pending/country', () => {
    it('should get pending submissions for verifier\'s country', async () => {
      const verifier = await createTestVerifier({ country: 'Ghana' });
      const authHeader = getAuthHeader(verifier);

      // Create pending submissions in Ghana
      await createTestSubmission({ country: 'Ghana', status: 'pending' });
      await createTestSubmission({ country: 'Ghana', status: 'pending' });

      // Create submission in different country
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

    it('should return 403 when user is not verifier or admin', async () => {
      const contributor = await createTestUser();
      const authHeader = getAuthHeader(contributor);

      const response = await request(app)
        .get('/api/submissions/pending/country')
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/submissions/stats', () => {
    it('should get submission statistics', async () => {
      await seedTestData({ submissions: 10 });

      const response = await request(app)
        .get('/api/submissions/stats')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body).toHaveProperty('stats');
      expect(response.body.stats).toHaveProperty('total');
      expect(response.body.stats).toHaveProperty('approved');
      expect(response.body.stats).toHaveProperty('pending');
      expect(response.body.stats).toHaveProperty('rejected');
      expect(response.body).toHaveProperty('topCountries');
    });
  });

  describe('POST /api/submissions/check-duplicate', () => {
    it('should detect duplicate URLs', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // Create a submission
      await createTestSubmission({
        url: 'https://example.com/check-article',
        status: 'pending'
      });

      // Check for duplicate
      const response = await request(app)
        .post('/api/submissions/check-duplicate')
        .set('Authorization', authHeader)
        .send({ url: 'https://example.com/check-article' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.isDuplicate).toBe(true);
      expect(response.body.existingSubmission).toBeDefined();
      expect(response.body.existingSubmission.url).toBe('https://example.com/check-article');
    });

    it('should detect duplicate URLs with normalization', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // Create a submission
      await createTestSubmission({
        url: 'https://example.com/normalized-article',
        status: 'pending'
      });

      // Check with different case and tracking params
      const response = await request(app)
        .post('/api/submissions/check-duplicate')
        .set('Authorization', authHeader)
        .send({ url: 'https://EXAMPLE.COM/normalized-article/?utm_source=test' })
        .expect(200);

      expect(response.body.isDuplicate).toBe(true);
    });

    it('should return false for non-duplicate URLs', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const response = await request(app)
        .post('/api/submissions/check-duplicate')
        .set('Authorization', authHeader)
        .send({ url: 'https://example.com/unique-url-12345' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.isDuplicate).toBe(false);
      expect(response.body.existingSubmission).toBeUndefined();
    });

    it('should not consider rejected submissions as duplicates', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // Create a rejected submission
      await createTestSubmission({
        url: 'https://example.com/rejected-article',
        status: 'rejected'
      });

      // Should not be detected as duplicate
      const response = await request(app)
        .post('/api/submissions/check-duplicate')
        .set('Authorization', authHeader)
        .send({ url: 'https://example.com/rejected-article' })
        .expect(200);

      expect(response.body.isDuplicate).toBe(false);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/submissions/check-duplicate')
        .send({ url: 'https://example.com/article' })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should return 400 for missing URL', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const response = await request(app)
        .post('/api/submissions/check-duplicate')
        .set('Authorization', authHeader)
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should return 400 for invalid URL format', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      const response = await request(app)
        .post('/api/submissions/check-duplicate')
        .set('Authorization', authHeader)
        .send({ url: 'not-a-valid-url' })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});

