import User from '../models/User.js';
import Submission from '../models/Submission.js';
import { paginate, searchAny } from '../models/helpers.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';
import cacheService from '../services/cacheService.js';

const notFound = (next) => next(new AppError('User not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));

// @desc    Get user profile
// @route   GET /api/users/:id
// @access  Public
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return notFound(next);

    // Get user's submission stats
    const stats = await Submission.aggregate([
      { $match: { submitter: user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const statusCounts = {
      total: 0,
      approved: 0,
      pending: 0,
      rejected: 0
    };

    stats.forEach(({ _id, count }) => {
      if (_id) statusCounts[_id] = count;
      statusCounts.total += count;
    });

    res.status(200).json({
      success: true,
      user: user.getPublicProfile(),
      stats: statusCounts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get leaderboard
// @route   GET /api/users/leaderboard
// @access  Public
export const getLeaderboard = async (req, res, next) => {
  try {
    const { page, limit, skip } = paginate(req.query);

    const [users, total] = await Promise.all([
      User.find({ isActive: true })
        .select('username country points badges')
        .sort({ points: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments({ isActive: true })
    ]);

    res.status(200).json({
      success: true,
      count: users.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      leaderboard: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (admin only)
// @route   GET /api/users
// @access  Private (admin)
export const getUsers = async (req, res, next) => {
  try {
    const { role, country, search } = req.query;
    const { page, limit, skip } = paginate(req.query);

    const where = {};
    if (role) where.role = role;
    if (country) where.country = country;
    if (search) Object.assign(where, searchAny(['username', 'email'], search));

    const [users, total] = await Promise.all([
      User.find(where)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(where)
    ]);

    res.status(200).json({
      success: true,
      count: users.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Award badge to user
// @route   POST /api/users/:id/badge
// @access  Private (admin)
export const awardBadge = async (req, res, next) => {
  try {
    const { name, icon } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) return notFound(next);

    // Check if badge already exists
    const hasBadge = user.badges.some((b) => b.name === name);
    if (hasBadge) {
      return next(new AppError('User already has this badge', 400, ErrorCodes.INVALID_INPUT));
    }

    user.badges.push({ name, icon, earnedAt: new Date() });
    await user.save();

    await cacheService.invalidateUsers();

    res.status(200).json({
      success: true,
      user: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role
// @route   PUT /api/users/:id/role
// @access  Private (admin)
export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!['contributor', 'verifier', 'admin'].includes(role)) {
      return next(new AppError('Invalid role', 400, ErrorCodes.INVALID_INPUT));
    }

    const user = await User.findById(req.params.id);

    if (!user) return notFound(next);

    user.role = role;
    await user.save();

    await cacheService.invalidateUsers();

    res.status(200).json({
      success: true,
      user: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
};

// Helper function for activate/deactivate
const setActive = (isActive, message) => async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return notFound(next);

    user.isActive = isActive;
    await user.save();

    await cacheService.invalidateUsers();

    res.status(200).json({
      success: true,
      message,
      user: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Deactivate user
// @route   PUT /api/users/:id/deactivate
// @access  Private (admin)
export const deactivateUser = setActive(false, 'User deactivated successfully');

// @desc    Activate user
// @route   PUT /api/users/:id/activate
// @access  Private (admin)
export const activateUser = setActive(true, 'User activated successfully');
