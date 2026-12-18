import request from 'supertest';
import app from '../../src/server.js';
import { createTestUser, cleanupTestData, getAuthHeader } from '../utils/testHelpers.js';
import Submission from '../../src/models/Submission.js';
import Notification from '../../src/models/Notification.js';

describe('Notifications API', () => {
  afterAll(async () => {
    await cleanupTestData();
  });

  describe('POST /api/submissions - notification creation', () => {
    it('should create notifications for verifiers when a submission is created', async () => {
      const contributor = await createTestUser('contributor', 'GH');
      const verifier = await createTestUser('verifier', 'GH');
      const admin = await createTestUser('admin', 'GH');

      const submissionData = {
        url: 'https://example.com/test-notification',
        title: 'Test Notification Submission',
        publisher: 'Test Publisher',
        country: 'GH',
        category: 'primary'
      };

      const res = await request(app)
        .post('/api/submissions')
        .set('Authorization', getAuthHeader(contributor))
        .send(submissionData);

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);

      // Check that notifications were created for verifier and admin
      const notifications = await Notification.findAll({
        where: { submission: res.body.submission.id }
      });

      expect(notifications.length).toBeGreaterThanOrEqual(2); // verifier + admin
      
      // Check notification content
      const verifierNotif = notifications.find(n => String(n.recipient) === String(verifier.id));
      expect(verifierNotif).toBeDefined();
      expect(verifierNotif.type).toBe('new_submission');
      expect(verifierNotif.title).toBe('New Submission');
      expect(verifierNotif.message).toContain('Test Notification Submission');
      expect(verifierNotif.isRead).toBe(false);
    });
  });

  describe('GET /api/notifications', () => {
    it('should get notifications for the logged-in verifier', async () => {
      const contributor = await createTestUser('contributor', 'GH');
      const verifier = await createTestUser('verifier', 'GH');

      // Create a submission that will generate notifications
      const testSubmission = await Submission.create({
        url: 'https://example.com/test',
        title: 'Test for Notifications',
        publisher: 'Test Publisher',
        country: 'GH',
        category: 'primary',
        submitter: contributor.id
      });

      // Create notifications manually for testing
      await Notification.create({
        type: 'new_submission',
        recipient: verifier.id,
        submission: testSubmission.id,
        title: 'Test Notification',
        message: 'Test message for verifier'
      });

      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', getAuthHeader(verifier));

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.notifications)).toBe(true);
      expect(res.body.notifications.length).toBeGreaterThan(0);

      // Check structure
      const notification = res.body.notifications[0];
      expect(notification).toHaveProperty('id');
      expect(notification).toHaveProperty('type');
      expect(notification).toHaveProperty('title');
      expect(notification).toHaveProperty('message');
      expect(notification).toHaveProperty('isRead');
      expect(notification).toHaveProperty('createdAt');
    });

    it('should filter unread notifications only', async () => {
      const verifier = await createTestUser('verifier', 'GH');

      await Notification.create({
        type: 'new_submission',
        recipient: verifier.id,
        title: 'Unread',
        message: 'Unread message'
      });

      const res = await request(app)
        .get('/api/notifications?unreadOnly=true')
        .set('Authorization', getAuthHeader(verifier));

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      
      // All should be unread
      res.body.notifications.forEach(notif => {
        expect(notif.isRead).toBe(false);
      });
    });

    it('should require authentication', async () => {
      const res = await request(app).get('/api/notifications');

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/notifications/unread/count', () => {
    it('should return unread notification count', async () => {
      const verifier = await createTestUser('verifier', 'GH');

      await Notification.create({
        type: 'new_submission',
        recipient: verifier.id,
        title: 'Test',
        message: 'Test message'
      });

      const res = await request(app)
        .get('/api/notifications/unread/count')
        .set('Authorization', getAuthHeader(verifier));

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.count).toBe('number');
      expect(res.body.count).toBeGreaterThanOrEqual(1);
    });

    it('should require authentication', async () => {
      const res = await request(app).get('/api/notifications/unread/count');

      expect(res.statusCode).toBe(401);
    });
  });

  describe('PUT /api/notifications/:id/read', () => {
    it('should mark a notification as read', async () => {
      const verifier = await createTestUser('verifier', 'GH');

      // Create a fresh unread notification
      const notificationToRead = await Notification.create({
        type: 'new_submission',
        recipient: verifier.id,
        title: 'Unread Test',
        message: 'This should be marked as read'
      });

      const res = await request(app)
        .put(`/api/notifications/${notificationToRead.id}/read`)
        .set('Authorization', getAuthHeader(verifier));

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.notification.isRead).toBe(true);
      expect(res.body.notification.readAt).toBeTruthy();
    });

    it('should not allow marking another user\'s notification as read', async () => {
      const contributor = await createTestUser('contributor', 'GH');
      const verifier = await createTestUser('verifier', 'GH');

      const notificationToRead = await Notification.create({
        type: 'new_submission',
        recipient: verifier.id,
        title: 'Unread Test',
        message: 'This should be marked as read'
      });

      const res = await request(app)
        .put(`/api/notifications/${notificationToRead.id}/read`)
        .set('Authorization', getAuthHeader(contributor));

      expect(res.statusCode).toBe(403);
    });

    it('should return 404 for non-existent notification', async () => {
      const verifier = await createTestUser('verifier', 'GH');

      const res = await request(app)
        .put('/api/notifications/00000000-0000-0000-0000-000000000000/read')
        .set('Authorization', getAuthHeader(verifier));

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/notifications/read-all', () => {
    it('should mark all notifications as read', async () => {
      const verifier = await createTestUser('verifier', 'GH');

      // Create multiple unread notifications
      await Notification.bulkCreate([
        {
          type: 'new_submission',
          recipient: verifier.id,
          title: 'Test 1',
          message: 'Message 1'
        },
        {
          type: 'new_submission',
          recipient: verifier.id,
          title: 'Test 2',
          message: 'Message 2'
        }
      ]);

      const res = await request(app)
        .put('/api/notifications/read-all')
        .set('Authorization', getAuthHeader(verifier));

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('marked as read');

      // Verify all are read
      const unreadCount = await Notification.count({
        where: { recipient: verifier.id, isRead: false }
      });
      expect(unreadCount).toBe(0);
    });
  });

  describe('DELETE /api/notifications/:id', () => {
    it('should delete a notification', async () => {
      const verifier = await createTestUser('verifier', 'GH');

      const notificationToDelete = await Notification.create({
        type: 'new_submission',
        recipient: verifier.id,
        title: 'To Delete',
        message: 'This will be deleted'
      });

      const res = await request(app)
        .delete(`/api/notifications/${notificationToDelete.id}`)
        .set('Authorization', getAuthHeader(verifier));

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify it's deleted
      const notification = await Notification.findByPk(notificationToDelete.id);
      expect(notification).toBeNull();
    });

    it('should not allow deleting another user\'s notification', async () => {
      const contributor = await createTestUser('contributor', 'GH');
      const verifier = await createTestUser('verifier', 'GH');

      const notificationToDelete = await Notification.create({
        type: 'new_submission',
        recipient: verifier.id,
        title: 'To Delete',
        message: 'This will be deleted'
      });

      const res = await request(app)
        .delete(`/api/notifications/${notificationToDelete.id}`)
        .set('Authorization', getAuthHeader(contributor));

      expect(res.statusCode).toBe(403);
    });
  });
});
