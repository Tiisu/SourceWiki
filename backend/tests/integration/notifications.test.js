import request from 'supertest';
import { createTestApp } from '../utils/testApp.js';
import {
  createTestUser,
  createTestSubmission,
  createTestVerifier,
  getAuthHeader
} from '../utils/testHelpers.js';
import Notification from '../../src/models/Notification.js';
import { createSubmissionReviewNotification } from '../../src/controllers/notificationController.js';

describe('Notifications API Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('POST /api/submissions/:id/verify - creates notifications', () => {
    it('should create notification when submission is approved', async () => {
      const contributor = await createTestUser();
      const verifier = await createTestVerifier();
      const submission = await createTestSubmission({ status: 'pending' }, contributor);

      const response = await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', getAuthHeader(verifier))
        .send({
          status: 'approved',
          credibility: 'credible',
          verifierNotes: 'Great source!'
        })
        .expect(200);

      expect(response.body.success).toBe(true);

      // Check notification was created
      const notifications = await Notification.findAll({
        where: { userId: contributor._id }
      });

      expect(notifications.length).toBe(1);
      expect(notifications[0].type).toBe('submission_approved');
      expect(notifications[0].title).toContain('approved');
      expect(notifications[0].message).toContain(submission.title);
      expect(notifications[0].message).toContain('Great source!');
      expect(notifications[0].submissionId).toBe(submission._id.toString());
      expect(notifications[0].isRead).toBe(false);
    });

    it('should create notification when submission is rejected', async () => {
      const contributor = await createTestUser();
      const verifier = await createTestVerifier();
      const submission = await createTestSubmission({ status: 'pending' }, contributor);

      await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', getAuthHeader(verifier))
        .send({
          status: 'rejected',
          verifierNotes: 'Source not reliable'
        })
        .expect(200);

      // Check notification was created
      const notifications = await Notification.findAll({
        where: { userId: contributor._id }
      });

      expect(notifications.length).toBe(1);
      expect(notifications[0].type).toBe('submission_rejected');
      expect(notifications[0].title).toContain('rejected');
      expect(notifications[0].message).toContain(submission.title);
      expect(notifications[0].message).toContain('Source not reliable');
      expect(notifications[0].isRead).toBe(false);
    });

    it('should create notification without verifier notes', async () => {
      const contributor = await createTestUser();
      const verifier = await createTestVerifier();
      const submission = await createTestSubmission({ status: 'pending' }, contributor);

      await request(app)
        .put(`/api/submissions/${submission._id}/verify`)
        .set('Authorization', getAuthHeader(verifier))
        .send({
          status: 'approved',
          credibility: 'credible'
        })
        .expect(200);

      const notifications = await Notification.findAll({
        where: { userId: contributor._id }
      });

      expect(notifications.length).toBe(1);
      expect(notifications[0].message).toContain(submission.title);
      expect(notifications[0].message).not.toContain("Verifier's notes");
    });
  });

  describe('GET /api/notifications', () => {
    it('should get user notifications', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // Create some notifications
      await createSubmissionReviewNotification(
        user._id,
        'sub-id-1',
        'approved',
        'Test Submission 1',
        'Good work!'
      );
      await createSubmissionReviewNotification(
        user._id,
        'sub-id-2',
        'rejected',
        'Test Submission 2',
        'Not reliable'
      );

      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.notifications.length).toBe(2);
      expect(response.body.total).toBe(2);
      expect(response.body.notifications[0].title).toBeDefined();
      expect(response.body.notifications[0].message).toBeDefined();
    });

    it('should filter unread notifications', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // Create notifications
      const notification1 = await createSubmissionReviewNotification(
        user._id,
        'sub-id-1',
        'approved',
        'Test 1'
      );
      const notification2 = await createSubmissionReviewNotification(
        user._id,
        'sub-id-2',
        'rejected',
        'Test 2'
      );

      // Mark one as read
      notification1.isRead = true;
      await notification1.save();

      const response = await request(app)
        .get('/api/notifications?unreadOnly=true')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.notifications.length).toBe(1);
      expect(response.body.notifications[0].isRead).toBe(false);
    });

    it('should require authentication', async () => {
      await request(app)
        .get('/api/notifications')
        .expect(401);
    });

    it('should only return notifications for the current user', async () => {
      const user1 = await createTestUser();
      const user2 = await createTestUser();

      await createSubmissionReviewNotification(user1._id, 'sub-1', 'approved', 'User 1 Sub');
      await createSubmissionReviewNotification(user2._id, 'sub-2', 'approved', 'User 2 Sub');

      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', getAuthHeader(user1))
        .expect(200);

      expect(response.body.notifications.length).toBe(1);
      expect(response.body.notifications[0].message).toContain('User 1 Sub');
    });

    it('should paginate notifications', async () => {
      const user = await createTestUser();
      
      // Create multiple notifications
      for (let i = 0; i < 5; i++) {
        await createSubmissionReviewNotification(
          user._id,
          `sub-${i}`,
          'approved',
          `Test ${i}`
        );
      }

      const response = await request(app)
        .get('/api/notifications?page=1&limit=3')
        .set('Authorization', getAuthHeader(user))
        .expect(200);

      expect(response.body.notifications.length).toBe(3);
      expect(response.body.total).toBe(5);
      expect(response.body.pages).toBe(2);
    });
  });

  describe('GET /api/notifications/unread/count', () => {
    it('should get unread notification count', async () => {
      const user = await createTestUser();
      const authHeader = getAuthHeader(user);

      // Create notifications
      const notification1 = await createSubmissionReviewNotification(
        user._id,
        'sub-1',
        'approved',
        'Test 1'
      );
      await createSubmissionReviewNotification(user._id, 'sub-2', 'approved', 'Test 2');
      await createSubmissionReviewNotification(user._id, 'sub-3', 'rejected', 'Test 3');

      // Mark one as read
      notification1.isRead = true;
      await notification1.save();

      const response = await request(app)
        .get('/api/notifications/unread/count')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(2);
    });

    it('should return 0 when no unread notifications', async () => {
      const user = await createTestUser();
      
      const response = await request(app)
        .get('/api/notifications/unread/count')
        .set('Authorization', getAuthHeader(user))
        .expect(200);

      expect(response.body.count).toBe(0);
    });
  });

  describe('PUT /api/notifications/:id/read', () => {
    it('should mark notification as read', async () => {
      const user = await createTestUser();
      const notification = await createSubmissionReviewNotification(
        user._id,
        'sub-1',
        'approved',
        'Test'
      );

      expect(notification.isRead).toBe(false);

      const response = await request(app)
        .put(`/api/notifications/${notification.id}/read`)
        .set('Authorization', getAuthHeader(user))
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.notification.isRead).toBe(true);

      // Verify in database
      const updated = await Notification.findByPk(notification.id);
      expect(updated.isRead).toBe(true);
    });

    it('should return 404 for non-existent notification', async () => {
      const user = await createTestUser();
      const fakeId = '507f1f77bcf86cd799439011';

      await request(app)
        .put(`/api/notifications/${fakeId}/read`)
        .set('Authorization', getAuthHeader(user))
        .expect(404);
    });

    it('should not allow marking another user\'s notification', async () => {
      const user1 = await createTestUser();
      const user2 = await createTestUser();
      
      const notification = await createSubmissionReviewNotification(
        user1._id,
        'sub-1',
        'approved',
        'Test'
      );

      await request(app)
        .put(`/api/notifications/${notification.id}/read`)
        .set('Authorization', getAuthHeader(user2))
        .expect(403);

      // Verify not changed
      const unchanged = await Notification.findByPk(notification.id);
      expect(unchanged.isRead).toBe(false);
    });
  });

  describe('PUT /api/notifications/read-all', () => {
    it('should mark all notifications as read', async () => {
      const user = await createTestUser();
      
      await createSubmissionReviewNotification(user._id, 'sub-1', 'approved', 'Test 1');
      await createSubmissionReviewNotification(user._id, 'sub-2', 'rejected', 'Test 2');
      await createSubmissionReviewNotification(user._id, 'sub-3', 'approved', 'Test 3');

      const response = await request(app)
        .put('/api/notifications/read-all')
        .set('Authorization', getAuthHeader(user))
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify all marked as read
      const notifications = await Notification.findAll({
        where: { userId: user._id }
      });
      expect(notifications.every(n => n.isRead)).toBe(true);
    });

    it('should only mark current user\'s notifications', async () => {
      const user1 = await createTestUser();
      const user2 = await createTestUser();
      
      await createSubmissionReviewNotification(user1._id, 'sub-1', 'approved', 'User 1');
      const user2Notification = await createSubmissionReviewNotification(
        user2._id,
        'sub-2',
        'approved',
        'User 2'
      );

      await request(app)
        .put('/api/notifications/read-all')
        .set('Authorization', getAuthHeader(user1))
        .expect(200);

      // User 2's notification should still be unread
      const unchanged = await Notification.findByPk(user2Notification.id);
      expect(unchanged.isRead).toBe(false);
    });
  });

  describe('DELETE /api/notifications/:id', () => {
    it('should delete notification', async () => {
      const user = await createTestUser();
      const notification = await createSubmissionReviewNotification(
        user._id,
        'sub-1',
        'approved',
        'Test'
      );

      const response = await request(app)
        .delete(`/api/notifications/${notification.id}`)
        .set('Authorization', getAuthHeader(user))
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify deleted
      const deleted = await Notification.findByPk(notification.id);
      expect(deleted).toBeNull();
    });

    it('should not allow deleting another user\'s notification', async () => {
      const user1 = await createTestUser();
      const user2 = await createTestUser();
      
      const notification = await createSubmissionReviewNotification(
        user1._id,
        'sub-1',
        'approved',
        'Test'
      );

      await request(app)
        .delete(`/api/notifications/${notification.id}`)
        .set('Authorization', getAuthHeader(user2))
        .expect(403);

      // Verify not deleted
      const unchanged = await Notification.findByPk(notification.id);
      expect(unchanged).not.toBeNull();
    });
  });

  describe('createSubmissionReviewNotification helper', () => {
    it('should create approved notification with notes', async () => {
      const user = await createTestUser();
      
      const notification = await createSubmissionReviewNotification(
        user._id,
        'submission-id',
        'approved',
        'Test Source',
        'Excellent work!'
      );

      expect(notification.userId).toBe(user._id.toString());
      expect(notification.type).toBe('submission_approved');
      expect(notification.title).toContain('approved');
      expect(notification.message).toContain('Test Source');
      expect(notification.message).toContain('Excellent work!');
      expect(notification.submissionId).toBe('submission-id');
      expect(notification.isRead).toBe(false);
    });

    it('should create rejected notification', async () => {
      const user = await createTestUser();
      
      const notification = await createSubmissionReviewNotification(
        user._id,
        'submission-id',
        'rejected',
        'Test Source',
        'Not reliable'
      );

      expect(notification.type).toBe('submission_rejected');
      expect(notification.title).toContain('rejected');
      expect(notification.message).toContain('rejected');
    });
  });
});
