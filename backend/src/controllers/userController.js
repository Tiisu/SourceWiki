import User from '../models/User.js';
import Submission from '../models/Submission.js';
import { isUuid, paginate, searchAny } from '../models/helpers.js';
import { STATUS_COUNT_ATTRIBUTES, toStatusCounts } from '../models/queries.js';
import { fn, literal } from 'sequelize';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';
import cacheService from '../services/cacheService.js';
import { BADGE_RULES, pointsFromSubmissions } from '../services/gamificationService.js';

const notFound = (next) => next(new AppError('User not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));

// @desc    Get user profile
// @route   GET /api/users/:id
// @access  Public
export const getUserProfile = async (req, res, next) => {
  try {
    if (!isUuid(req.params.id)) return notFound(next);

    const user = await User.findByPk(req.params.id);

    // Deactivated accounts are hidden from the public, as on the leaderboard
    if (!user || !user.isActive) return notFound(next);

    // Get user's submission stats
    const [row] = await Submission.findAll({
      where: { submitter: user.id },
      attributes: [
        ...STATUS_COUNT_ATTRIBUTES,
        [fn('SUM', literal("CASE WHEN status = 'approved' AND credibility = 'credible' THEN 1 ELSE 0 END")), 'approvedCredible']
      ],
      raw: true
    });
    const counts = toStatusCounts(row);
    const approvedCredible = Number(row?.approvedCredible) || 0;

    res.status(200).json({
      success: true,
      // This route is public, so never include the email
      user: user.getPublicView(),
      stats: {
        ...counts,
        approvedCredible,
        // Points earned from the user's own approved submissions (reviews and
        // admin awards are not included)
        points: pointsFromSubmissions({ approved: counts.approved, approvedCredible })
      }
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
    const { country } = req.query;
    const limit = parseInt(req.query.limit, 10) || 20;

    const where = { isActive: true };
    if (country) where.country = country;

    const [users, total] = await Promise.all([
      User.findAll({
        where,
        attributes: ['id', 'username', 'country', 'role', 'points', 'badges', 'createdAt'],
        order: [['points', 'DESC']],
        limit
      }),
      User.count({ where })
    ]);

    res.status(200).json({
      success: true,
      count: users.length,
      total,
      users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Award badge to user (admin only)
// @route   POST /api/users/:id/badge
// @access  Private (admin)
export const awardBadge = async (req, res, next) => {
  try {
    const { name, icon } = req.body;

    const user = await User.findByPk(req.params.id);

    if (!user) return notFound(next);

    // Check if badge already exists
    if (user.badges.some((badge) => badge.name === name)) {
      return next(new AppError('User already has this badge', 400, ErrorCodes.RESOURCE_ALREADY_EXISTS));
    }

    user.badges = [...user.badges, { name, icon }];
    await user.save();

    // Invalidate user caches
    await cacheService.invalidateUsers();
    await cacheService.del(cacheService.userProfileKey(user.id));

    res.status(200).json({
      success: true,
      user: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role (admin only)
// @route   PUT /api/users/:id/role
// @access  Private (admin)
export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!['contributor', 'verifier', 'admin'].includes(role)) {
      return next(new AppError('Invalid role', 400, ErrorCodes.INVALID_INPUT));
    }

    const user = await User.findByPk(req.params.id);

    if (!user) return notFound(next);

    await user.update({ role });

    // Invalidate user caches
    await cacheService.invalidateUsers();
    await cacheService.del(cacheService.userProfileKey(user.id));

    res.status(200).json({
      success: true,
      user: user.getPublicProfile()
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
    const { page, limit, offset } = paginate(req.query);

    const where = {};
    if (role) where.role = role;
    if (country) where.country = country;
    if (search) Object.assign(where, searchAny(['username', 'email'], search));

    const { rows: users, count: total } = await User.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      offset,
      limit
    });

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

const setActive = (isActive, message) => async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) return notFound(next);

    await user.update({ isActive });

    // Invalidate user caches
    await cacheService.invalidateUsers();
    await cacheService.del(cacheService.userProfileKey(user.id));

    res.status(200).json({
      success: true,
      message,
      user: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Deactivate user (admin only)
// @route   PUT /api/users/:id/deactivate
// @access  Private (admin)
export const deactivateUser = setActive(false, 'User deactivated successfully');

// @desc    Activate user (admin only)
// @route   PUT /api/users/:id/activate
// @access  Private (admin)
export const activateUser = setActive(true, 'User activated successfully');

// @desc    Get badge rules
// @route   GET /api/users/badges/rules
// @access  Public
export const getBadgeRules = async (req, res, next) => {
  try {
    // Return badge rules without the earned() function
    const rules = BADGE_RULES.map(({ id, name, icon, description }) => ({
      id,
      name,
      icon,
      description
    }));

    res.status(200).json({
      success: true,
      count: rules.length,
      badges: rules
    });
  } catch (error) {
    next(error);
  }
};
