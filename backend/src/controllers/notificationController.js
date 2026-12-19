import { Op } from 'sequelize';
import Notification, { includeSubmission } from '../models/Notification.js';
import { paginate } from '../models/helpers.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';

// @desc    Get notifications for logged-in user
// @route   GET /api/notifications
// @access  Private
export const getNotifications = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query, 50);
    const { unreadOnly } = req.query;

    const where = { recipient: req.user.id };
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
        recipient: req.user.id,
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

    // Check if user is the recipient
    if (String(notification.recipient) !== String(req.user.id)) {
      return next(new AppError('Not authorized to update this notification', 403, ErrorCodes.UNAUTHORIZED_ACCESS));
    }

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await notification.save();
    }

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
    const [updatedCount] = await Notification.update(
      { isRead: true, readAt: new Date() },
      {
        where: {
          recipient: req.user.id,
          isRead: false
        }
      }
    );

    res.status(200).json({
      success: true,
      message: `${updatedCount} notification(s) marked as read`
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
export const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findByPk(req.params.id);

    if (!notification) {
      return next(new AppError('Notification not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
    }

    // Check if user is the recipient
    if (String(notification.recipient) !== String(req.user.id)) {
      return next(new AppError('Not authorized to delete this notification', 403, ErrorCodes.UNAUTHORIZED_ACCESS));
    }

    await notification.destroy();

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper function to create notifications for verifiers of a country
 * @param {string} country - Country code
 * @param {string} submissionId - ID of the submission
 * @param {string} submissionTitle - Title of the submission
 * @param {string} submitterUsername - Username of the submitter
 */
export const createNotificationsForVerifiers = async (country, submissionId, submissionTitle, submitterUsername) => {
  try {
    // Find all verifiers and admins for the country
    const User = (await import('./userController.js')).default || (await import('../models/User.js')).default;
    
    const where = {
      role: { [Op.in]: ['verifier', 'admin'] },
      isActive: true
    };

    // Verifiers only see their country, admins see all
    // We'll notify verifiers who match the country, and all admins
    const verifiers = await User.findAll({
      where: {
        [Op.and]: [
          where,
          {
            [Op.or]: [
              { role: 'admin' },
              { role: 'verifier', country }
            ]
          }
        ]
      }
    });

    if (verifiers.length === 0) {
      console.log(`No verifiers found for country ${country}`);
      return [];
    }

    // Create notifications for each verifier
    const notifications = await Promise.all(
      verifiers.map(verifier =>
        Notification.create({
          type: 'new_submission',
          recipient: verifier.id,
          submission: submissionId,
          title: 'New Submission',
          message: `${submitterUsername} submitted "${submissionTitle}" for review`
        })
      )
    );

    console.log(`Created ${notifications.length} notification(s) for new submission ${submissionId}`);
    return notifications;
  } catch (error) {
    console.error('Error creating notifications for verifiers:', error);
    // Don't throw - notification failure shouldn't break submission creation
    return [];
  }
};
