import request from 'supertest';
import { createTestApp } from '../utils/testApp.js';
import {
  createTestUser,
  createTestAdmin,
  createTestVerifier,
  createTestSubmission,
  getAuthHeader
} from '../utils/testHelpers.js';
import CountryStats from '../../src/models/CountryStats.js';

/**
 * Every place in a JSON value where an email shows up: an `email` key, or a
 * string equal to one of the given addresses (in case it hides under another key).
 */
const findEmails = (value, addresses, path = '$') => {
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => findEmails(item, addresses, `${path}[${i}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) => [
      ...(key.toLowerCase() === 'email' ? [`${path}.${key}`] : []),
      ...findEmails(child, addresses, `${path}.${key}`)
    ]);
  }
  return typeof value === 'string' && addresses.includes(value) ? [path] : [];
};

describe('Email addresses in API responses', () => {
  let app;
  let contributor;
  let verifier;
  let admin;
  let submission;
  let addresses;

  beforeAll(() => {
    app = createTestApp();
  });

  beforeEach(async () => {
    contributor = await createTestUser({
      username: 'privacy_contributor',
      email: 'contributor@example.com',
      country: 'GH',
      points: 50
    });
    verifier = await createTestVerifier({
      username: 'privacy_verifier',
      email: 'verifier@example.com',
      country: 'GH'
    });
    admin = await createTestAdmin({
      username: 'privacy_admin',
      email: 'admin@example.com',
      country: 'GH'
    });
    addresses = [contributor.email, verifier.email, admin.email];

    submission = await createTestSubmission(
      {
        country: 'GH',
        status: 'approved',
        credibility: 'credible',
        verifier: verifier.id,
        verifiedAt: new Date()
      },
      contributor
    );

    // A country record that lists users, the way the country endpoints populate them
    await CountryStats.create({
      countryCode: 'GH',
      countryName: 'Ghana',
      verifiers: [{ userId: verifier.id, assignedDate: new Date().toISOString(), isActive: true }],
      topContributors: [{ userId: contributor.id, submissions: 1 }],
      topVerifiers: [{ userId: verifier.id, verifications: 1 }]
    });
  });

  describe('public endpoints never return email addresses', () => {
    // Ids only exist once beforeEach has run, so each URL is built lazily
    const publicEndpoints = {
      'GET /api/users/:id': () => `/api/users/${contributor.id}`,
      'GET /api/users/leaderboard': () => '/api/users/leaderboard',
      'GET /api/submissions': () => '/api/submissions',
      'GET /api/submissions/:id': () => `/api/submissions/${submission.id}`,
      'GET /api/countries': () => '/api/countries',
      'GET /api/countries/:code/stats': () => '/api/countries/GH/stats',
      'GET /api/countries/:code/submissions': () => '/api/countries/GH/submissions'
    };

    it.each(Object.keys(publicEndpoints))('%s', async (name) => {
      const response = await request(app).get(publicEndpoints[name]()).expect(200);

      // The endpoint must actually return the users, or this test proves nothing
      expect(JSON.stringify(response.body)).toMatch(/privacy_(contributor|verifier)/);
      // Lists the JSON paths where an email appeared, so a failure says where
      expect(findEmails(response.body, addresses)).toEqual([]);
    });
  });

  describe('private endpoints still return the emails they need', () => {
    it('GET /api/auth/me returns your own email', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', getAuthHeader(contributor))
        .expect(200);

      expect(response.body.user.email).toBe(contributor.email);
    });

    it('GET /api/admin/users returns emails to admins', async () => {
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', getAuthHeader(admin))
        .expect(200);

      const emails = response.body.users.map((user) => user.email);
      expect(emails).toEqual(expect.arrayContaining(addresses));
    });

    it('GET /api/users returns emails to admins', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', getAuthHeader(admin))
        .expect(200);

      const emails = response.body.users.map((user) => user.email);
      expect(emails).toEqual(expect.arrayContaining(addresses));
    });
  });
});
