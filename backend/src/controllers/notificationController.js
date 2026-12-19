import Notification, { includeSubmission } from '../models/Notification.js';
import { paginate } from '../models/helpers.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';

// @desc    Get user's notifications
// @route   GET /api/notifications
// @access  Private
export const getNotifications = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { unreadOnly } = req.query;

    const where = { userId: req.user.id };
    if (unreadOnly === 'true') {
      where.isRead = false;
    }

    const result = await Notification.findAndCountAll({
      where,
      include: [includeSubmission()],
      order: [['createdAt', 'DESC']],
      offset,
      limit,
      distinct: true
    });

    res.status(200).json({
      success: true,
      count: result.rows.length,
      total: result.count,
      page,
      pages: Math.ceil(result.count / limit),
      notifications: result.rows
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get unread notification count
// @route   GET /api/notifications/unread/count
// @access  Private
export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.count({
      where: {
        userId: req.user.id,
        isRead: false
      }
    });

    res.status(200).json({
      success: true,
      count
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
export const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findByPk(req.params.id);

    if (!notification) {
      return next(new AppError('Notification not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
    }

    // Check if notification belongs to user
    if (String(notification.userId) !== String(req.user.id)) {
      return next(new AppError('Not authorized to update this notification', 403, ErrorCodes.UNAUTHORIZED_ACCESS));
    }

    notification.isRead = true;
    await notification.save();

    res.status(200).json({
      success: true,
      notification
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
export const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.update(
      { isRead: true },
      {
        where: {
          userId: req.user.id,
          isRead: false
        }
      }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Private
export const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findByPk(req.params.id);

    if (!notification) {
      return next(new AppError('Notification not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
    }

    // Check if notification belongs to user
    if (String(notification.userId) !== String(req.user.id)) {
      return next(new AppError('Not authorized to delete this notification', 403, ErrorCodes.UNAUTHORIZED_ACCESS));
    }

    await notification.destroy();

    res.status(200).json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper function to create a notification for a submission review
 * @param {string} userId - ID of the user to notify
 * @param {string} submissionId - ID of the submission
 * @param {string} status - 'approved' or 'rejected'
 * @param {string} submissionTitle - Title of the submission
 * @param {string} verifierNotes - Notes from the verifier (optional)
 */
export const createSubmissionReviewNotification = async (
  userId,
  submissionId,
  status,
  submissionTitle,
  verifierNotes = null
) => {
  const isApproved = status === 'approved';
  
  const title = isApproved
    ? '✅ Your submission was approved!'
    : '❌ Your submission was rejected';

  let message = isApproved
    ? `Your submission "${submissionTitle}" has been approved by a verifier.`
    : `Your submission "${submissionTitle}" was rejected by a verifier.`;

  if (verifierNotes) {
    message += `\n\nVerifier's notes: ${verifierNotes}`;
  }

  const notification = await Notification.create({
    userId,
    type: `submission_${status}`,
    title,
    message,
    submissionId,
    isRead: false
  });

  return notification;
};
