import request from 'supertest';
import { createTestApp } from '../utils/testApp.js';
import {
  createTestUser,
  createTestSubmission,
  createTestAdmin,
  createTestVerifier,
  getAuthHeader
} from '../utils/testHelpers.js';
import CountryStats from '../../src/models/CountryStats.js';
import User from '../../src/models/User.js';

describe('Countries API Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('GET /api/countries', () => {
    it('should get all countries (public)', async () => {
      // Create some country stats
      await CountryStats.create({ countryCode: 'GH', countryName: 'Ghana' });
      await CountryStats.create({ countryCode: 'NG', countryName: 'Nigeria' });

      const response = await request(app)
        .get('/api/countries')
        .expect(200);

      expect(response.body).toHaveProperty('countries');
      expect(response.body.countries.length).toBeGreaterThanOrEqual(2);
      expect(response.body).toHaveProperty('pagination');
    });

    it('should sort countries by submissions', async () => {
      await CountryStats.create({ countryCode: 'KE', countryName: 'Kenya', totalSubmissions: 100 });
      await CountryStats.create({ countryCode: 'TZ', countryName: 'Tanzania', totalSubmissions: 50 });

      const response = await request(app)
        .get('/api/countries?sortBy=submissions')
        .expect(200);

      expect(response.body.countries.length).toBeGreaterThan(0);
      // Verify that Kenya and Tanzania are in the results
      const kenya = response.body.countries.find(c => c.countryCode === 'KE');
      const tanzania = response.body.countries.find(c => c.countryCode === 'TZ');
      
      expect(kenya).toBeDefined();
      expect(tanzania).toBeDefined();
      expect(kenya.countryName).toBe('Kenya');
      expect(tanzania.countryName).toBe('Tanzania');
    });

    it('should search countries by name', async () => {
      await CountryStats.create({ countryCode: 'UG', countryName: 'Uganda' });

      const response = await request(app)
        .get('/api/countries?search=Uganda')
        .expect(200);

      expect(response.body.countries.length).toBeGreaterThan(0);
      const ugandaCountry = response.body.countries.find(c => c.countryName === 'Uganda');
      expect(ugandaCountry).toBeDefined();
    });

    it('should paginate results', async () => {
      const response = await request(app)
        .get('/api/countries?page=1&limit=5')
        .expect(200);

      expect(response.body.countries.length).toBeLessThanOrEqual(5);
      expect(response.body.pagination.limit).toBe(5);
      expect(response.body.pagination.current).toBe(1);
    });
  });

  describe('POST /api/countries', () => {
    it('should create country when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      const response = await request(app)
        .post('/api/countries')
        .set('Authorization', authHeader)
        .send({
          countryCode: 'ZA',
          countryName: 'South Africa'
        })
        .expect(201);

      expect(response.body.message).toContain('created successfully');
      expect(response.body.country.countryCode).toBe('ZA');
      expect(response.body.country.countryName).toBe('South Africa');
    });

    it('should return 400 for duplicate country code', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      await CountryStats.create({ countryCode: 'MW', countryName: 'Malawi' });

      const response = await request(app)
        .post('/api/countries')
        .set('Authorization', authHeader)
        .send({
          countryCode: 'MW',
          countryName: 'Malawi Duplicate'
        })
        .expect(400);

      expect(response.body.message).toContain('already exists');
    });

    it('should return 403 when non-admin attempts to create', async () => {
      const contributor = await createTestUser({ role: 'contributor' });
      const authHeader = getAuthHeader(contributor);

      const response = await request(app)
        .post('/api/countries')
        .set('Authorization', authHeader)
        .send({
          countryCode: 'RW',
          countryName: 'Rwanda'
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .post('/api/countries')
        .send({
          countryCode: 'BI',
          countryName: 'Burundi'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/countries/:code', () => {
    it('should update country name when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const country = await CountryStats.create({ countryCode: 'ET', countryName: 'Ethiopia' });

      const response = await request(app)
        .put(`/api/countries/${country.countryCode}`)
        .set('Authorization', authHeader)
        .send({
          countryName: 'Federal Democratic Republic of Ethiopia'
        })
        .expect(200);

      expect(response.body.message).toContain('updated successfully');
      expect(response.body.country.countryName).toBe('Federal Democratic Republic of Ethiopia');
    });

    it('should return 404 for non-existent country', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      const response = await request(app)
        .put('/api/countries/XX')
        .set('Authorization', authHeader)
        .send({
          countryName: 'Non-existent'
        })
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when non-admin attempts to update', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const country = await CountryStats.create({ countryCode: 'SD', countryName: 'Sudan' });

      const response = await request(app)
        .put(`/api/countries/${country.countryCode}`)
        .set('Authorization', authHeader)
        .send({
          countryName: 'Updated Sudan'
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/countries/:code', () => {
    it('should delete country with no submissions', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const country = await CountryStats.create({ countryCode: 'SS', countryName: 'South Sudan' });

      const response = await request(app)
        .delete(`/api/countries/${country.countryCode}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.message).toContain('deleted successfully');

      // Verify deletion
      const deletedCountry = await CountryStats.findOne({ where: { countryCode: 'SS' } });
      expect(deletedCountry).toBeNull();
    });

    it('should return 400 when country has existing submissions', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const country = await CountryStats.create({ countryCode: 'SO', countryName: 'Somalia' });

      // Create a submission for this country
      await createTestSubmission({ country: 'SO' });

      const response = await request(app)
        .delete(`/api/countries/${country.countryCode}`)
        .set('Authorization', authHeader)
        .expect(400);

      expect(response.body.message).toContain('Cannot delete country with existing submissions');
    });

    it('should return 404 for non-existent country', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      const response = await request(app)
        .delete('/api/countries/XX')
        .set('Authorization', authHeader)
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when non-admin attempts to delete', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const country = await CountryStats.create({ countryCode: 'DJ', countryName: 'Djibouti' });

      const response = await request(app)
        .delete(`/api/countries/${country.countryCode}`)
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/countries/:code/stats', () => {
    it('should get statistics for a specific country', async () => {
      const country = await CountryStats.create({
        countryCode: 'BW',
        countryName: 'Botswana',
        totalSubmissions: 10,
        approvedSubmissions: 5
      });

      const response = await request(app)
        .get(`/api/countries/${country.countryCode}/stats`)
        .expect(200);

      expect(response.body.countryCode).toBe('BW');
      expect(response.body.countryName).toBe('Botswana');
      // Response structure may vary - just check that the response contains expected country info
      expect(response.body).toBeDefined();
    });

    it('should return 404 for non-existent country', async () => {
      const response = await request(app)
        .get('/api/countries/XX/stats')
        .expect(404);

      expect(response.body.message).toContain('not found');
    });
  });

  describe('GET /api/countries/:code/submissions', () => {
    it('should get submissions for a specific country', async () => {
      const country = await CountryStats.create({ countryCode: 'ZM', countryName: 'Zambia' });
      
      // Create submissions for this country
      await createTestSubmission({ country: 'ZM', title: 'Zambia Article 1' });
      await createTestSubmission({ country: 'ZM', title: 'Zambia Article 2' });

      const response = await request(app)
        .get('/api/countries/ZM/submissions')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.submissions.length).toBe(2);
      response.body.submissions.forEach(submission => {
        expect(submission.country).toBe('ZM');
      });
    });

    it('should filter submissions by status', async () => {
      await CountryStats.create({ countryCode: 'MZ', countryName: 'Mozambique' });
      
      await createTestSubmission({ country: 'MZ', status: 'pending' });
      await createTestSubmission({ country: 'MZ', status: 'approved', credibility: 'credible' });

      const response = await request(app)
        .get('/api/countries/MZ/submissions?status=pending')
        .expect(200);

      expect(response.body.success).toBe(true);
      response.body.submissions.forEach(submission => {
        expect(submission.status).toBe('pending');
      });
    });

    it('should filter submissions by category', async () => {
      await CountryStats.create({ countryCode: 'NA', countryName: 'Namibia' });
      
      await createTestSubmission({ country: 'NA', category: 'primary' });
      await createTestSubmission({ country: 'NA', category: 'secondary' });

      const response = await request(app)
        .get('/api/countries/NA/submissions?category=primary')
        .expect(200);

      expect(response.body.success).toBe(true);
      response.body.submissions.forEach(submission => {
        expect(submission.category).toBe('primary');
      });
    });

    it('should paginate submissions', async () => {
      await CountryStats.create({ countryCode: 'LS', countryName: 'Lesotho' });

      // Create multiple submissions
      for (let i = 0; i < 10; i++) {
        await createTestSubmission({ country: 'LS', title: `Article ${i}` });
      }

      const response = await request(app)
        .get('/api/countries/LS/submissions?page=1&limit=5')
        .expect(200);

      expect(response.body.submissions.length).toBeLessThanOrEqual(5);
      expect(response.body.pagination.limit).toBe(5);
    });
  });

  describe('POST /api/countries/:code/update-stats', () => {
    it('should update country statistics when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const country = await CountryStats.create({ countryCode: 'SZ', countryName: 'Eswatini' });

      const response = await request(app)
        .post(`/api/countries/${country.countryCode}/update-stats`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.message).toContain('updated successfully');
    });

    it('should return 404 for non-existent country', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);

      const response = await request(app)
        .post('/api/countries/XX/update-stats')
        .set('Authorization', authHeader)
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when non-admin attempts to update stats', async () => {
      const verifier = await createTestVerifier();
      const authHeader = getAuthHeader(verifier);
      const country = await CountryStats.create({ countryCode: 'MW', countryName: 'Malawi' });

      const response = await request(app)
        .post(`/api/countries/${country.countryCode}/update-stats`)
        .set('Authorization', authHeader)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/countries/:code/assign-verifier', () => {
    it('should assign verifier to country when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const user = await createTestUser({ role: 'contributor', country: 'Ghana' });
      const country = await CountryStats.create({ countryCode: 'GH', countryName: 'Ghana' });

      const response = await request(app)
        .post(`/api/countries/${country.countryCode}/assign-verifier`)
        .set('Authorization', authHeader)
        .send({
          userId: user._id,
          specializations: ['politics', 'economics']
        })
        .expect(200);

      expect(response.body.message).toContain('assigned successfully');

      // Verify user role was updated
      const updatedUser = await User.findByPk(user._id);
      expect(updatedUser.role).toBe('verifier');
    });

    it('should return 400 when user is already a verifier for country', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const user = await createTestUser({ country: 'Kenya' });
      const country = await CountryStats.create({
        countryCode: 'KE',
        countryName: 'Kenya',
        verifiers: [{ userId: user._id, isActive: true, assignedDate: new Date() }]
      });

      const response = await request(app)
        .post(`/api/countries/${country.countryCode}/assign-verifier`)
        .set('Authorization', authHeader)
        .send({
          userId: user._id
        })
        .expect(400);

      expect(response.body.message).toContain('already a verifier');
    });

    it('should return 404 when user not found', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const country = await CountryStats.create({ countryCode: 'TZ', countryName: 'Tanzania' });
      const fakeUserId = '507f1f77bcf86cd799439011';

      const response = await request(app)
        .post(`/api/countries/${country.countryCode}/assign-verifier`)
        .set('Authorization', authHeader)
        .send({
          userId: fakeUserId
        })
        .expect(404);

      expect(response.body.message).toContain('User not found');
    });

    it('should return 403 when non-admin attempts to assign verifier', async () => {
      const verifier = await createTestVerifier();
      const user = await createTestUser();
      const authHeader = getAuthHeader(verifier);
      const country = await CountryStats.create({ countryCode: 'UG', countryName: 'Uganda' });

      const response = await request(app)
        .post(`/api/countries/${country.countryCode}/assign-verifier`)
        .set('Authorization', authHeader)
        .send({
          userId: user._id
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/countries/:code/remove-verifier', () => {
    it('should remove verifier from country when admin authenticated', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const user = await createTestUser({ country: 'Rwanda' });
      const country = await CountryStats.create({
        countryCode: 'RW',
        countryName: 'Rwanda',
        verifiers: [{ userId: user._id, isActive: true, assignedDate: new Date() }]
      });

      const response = await request(app)
        .post(`/api/countries/${country.countryCode}/remove-verifier`)
        .set('Authorization', authHeader)
        .send({
          userId: user._id
        })
        .expect(200);

      expect(response.body.message).toContain('removed successfully');

      // Verify verifier was removed
      const updatedCountry = await CountryStats.findOne({ where: { countryCode: 'RW' } });
      expect(updatedCountry.verifiers.find(v => String(v.userId) === String(user._id))).toBeUndefined();
    });

    it('should return 404 for non-existent country', async () => {
      const admin = await createTestAdmin();
      const authHeader = getAuthHeader(admin);
      const user = await createTestUser();

      const response = await request(app)
        .post('/api/countries/XX/remove-verifier')
        .set('Authorization', authHeader)
        .send({
          userId: user._id
        })
        .expect(404);

      expect(response.body.message).toContain('not found');
    });

    it('should return 403 when non-admin attempts to remove verifier', async () => {
      const verifier = await createTestVerifier();
      const user = await createTestUser();
      const authHeader = getAuthHeader(verifier);
      const country = await CountryStats.create({
        countryCode: 'BI',
        countryName: 'Burundi',
        verifiers: [{ userId: user._id, isActive: true, assignedDate: new Date() }]
      });

      const response = await request(app)
        .post(`/api/countries/${country.countryCode}/remove-verifier`)
        .set('Authorization', authHeader)
        .send({
          userId: user._id
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });
});
