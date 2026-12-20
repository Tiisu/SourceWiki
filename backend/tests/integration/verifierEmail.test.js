import { jest } from '@jest/globals';
import request from 'supertest';

// Mocks: must be set up BEFORE the app is imported, otherwise the real sendEmail will be used
const sendEmail = jest.fn().mockResolvedValue({});
jest.unstable_mockModule('../../src/services/emailService.js', () => ({ sendEmail }));

// App and helpers: imported after the mock so they use the fake sendEmail
const { createTestApp } = await import('../utils/testApp.js');
const { createTestUser, createTestVerifier, getAuthHeader, cleanupTestData } =
  await import('../utils/testHelpers.js');

describe('Verifier notification email on new submission', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  beforeEach(async () => {
    await cleanupTestData();
    sendEmail.mockClear();
    process.env.ADMIN_EMAIL = 'admin@test.local';
  });

  const submitFrom = (submitter, country) =>
    request(app)
      .post('/api/submissions')
      .set('Authorization', getAuthHeader(submitter))
      .send({
        url: 'https://example.com/article',
        title: 'Test Article',
        publisher: 'Test Publisher',
        country,
        category: 'secondary'
      })
      .expect(201);

  // The verifier email is the one whose subject starts with "Action Required"
  const verifierEmailRecipients = () => {
    const call = sendEmail.mock.calls.find(([, subject]) => subject.startsWith('Action Required'));
    return call[0];
  };

  it('emails only the verifiers assigned to the submission country', async () => {
    await createTestVerifier({ email: 'gh1@test.local', country: 'GH' });
    await createTestVerifier({ email: 'gh2@test.local', country: 'GH' });
    await createTestVerifier({ email: 'ke1@test.local', country: 'KE' });
    await createTestUser({ email: 'gh-contrib@test.local', country: 'GH' }); // not a verifier
    const submitter = await createTestUser({ country: 'NG' });

    await submitFrom(submitter, 'GH');

    expect([...verifierEmailRecipients()].sort()).toEqual(['gh1@test.local', 'gh2@test.local']);
  });

  it('falls back to ADMIN_EMAIL when the country has no verifiers', async () => {
    await createTestVerifier({ email: 'gh1@test.local', country: 'GH' });
    const submitter = await createTestUser();

    await submitFrom(submitter, 'KE');

    expect(verifierEmailRecipients()).toEqual(['admin@test.local']);
  });

  it('uses the country display name and also emails the submitter', async () => {
    await createTestVerifier({ email: 'gh1@test.local', country: 'GH' });
    const submitter = await createTestUser({ email: 'sub@test.local', country: 'NG' });

    await submitFrom(submitter, 'GH');

    expect(sendEmail).toHaveBeenCalledTimes(2);
    const recipients = sendEmail.mock.calls.map(([to]) => to);
    expect(recipients).toContain('sub@test.local');

    const [, subject, body] = sendEmail.mock.calls.find(([, s]) => s.startsWith('Action Required'));
    expect(subject).toContain('Ghana');
    expect(subject).not.toContain('GH');
    expect(body).toContain('Ghana');
  });
});