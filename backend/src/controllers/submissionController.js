import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { paginate, searchAny } from '../models/helpers.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';
import { sendEmail } from '../services/emailService.js';
import cacheService from '../services/cacheService.js';
import { awardEarnedBadgesSafely } from '../services/gamificationService.js';

const listResponse = (res, docs, count, page, limit) =>
  res.status(200).json({
    success: true,
    count: docs.length,
    total: count,
    page,
    pages: Math.ceil(count / limit),
    submissions: docs
  });

// @desc    Create new submission
// @route   POST /api/submissions
// @access  Private
export const createSubmission = async (req, res, next) => {
  try {
    const { url, title, publisher, country, category, wikipediaArticle, fileType, fileName } = req.body;

    const submission = await Submission.create({
      url,
      title,
      publisher,
      country,
      category,
      wikipediaArticle,
      fileType: fileType || 'url',
      fileName,
      submitter: req.user.id
    });

    // Award points to user
    await User.findByIdAndUpdate(req.user.id, { $inc: { points: 10 } });
    const newBadges = await awardEarnedBadgesSafely(req.user.id);

    // Populate submitter
    await submission.populate('submitter', 'username country email');

    // Invalidate submission caches
    await cacheService.invalidateSubmissions();
    await cacheService.invalidateCountry(country);

    res.status(201).json({
      success: true,
      submission,
      newBadges
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all submissions with filters
// @route   GET /api/submissions
// @access  Public
export const getSubmissions = async (req, res, next) => {
  try {
    const { country, category, status, search } = req.query;
    const { page, limit, skip } = paginate(req.query);

    const where = {};
    if (country) where.country = country;
    if (category) where.category = category;
    if (status) where.status = status;
    if (search) Object.assign(where, searchAny(['title', 'publisher'], search));

    const [docs, count] = await Promise.all([
      Submission.find(where)
        .populate('submitter', 'username country')
        .populate('verifier', 'username country')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Submission.countDocuments(where)
    ]);

    listResponse(res, docs, count, page, limit);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single submission
// @route   GET /api/submissions/:id
// @access  Public
export const getSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('submitter', 'username email country role points badges')
      .populate('verifier', 'username country role');

    if (!submission) {
      return next(new AppError('Submission not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
    }

    res.status(200).json({
      success: true,
      submission
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's submissions
// @route   GET /api/submissions/my/submissions
// @access  Private
export const getMySubmissions = async (req, res, next) => {
  try {
    const { page, limit, skip } = paginate(req.query);

    const [docs, count] = await Promise.all([
      Submission.find({ submitter: req.user.id })
        .populate('verifier', 'username country')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Submission.countDocuments({ submitter: req.user.id })
    ]);

    listResponse(res, docs, count, page, limit);
  } catch (error) {
    next(error);
  }
};

// @desc    Update submission (only by submitter before verification)
// @route   PUT /api/submissions/:id
// @access  Private
export const updateSubmission = async (req, res, next) => {
  try {
    let submission = await Submission.findById(req.params.id);

    if (!submission) {
      return next(new AppError('Submission not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
    }

    // Check if user is the submitter
    if (String(submission.submitter) !== String(req.user.id)) {
      return next(new AppError('Not authorized to update this submission', 403, ErrorCodes.UNAUTHORIZED_ACCESS));
    }

    // Can't update if already verified
    if (submission.status !== 'pending') {
      return next(new AppError('Cannot update a verified submission', 400, ErrorCodes.SUBMISSION_LOCKED));
    }

    const { title, publisher, wikipediaArticle, category } = req.body;
    if (title) submission.title = title;
    if (publisher) submission.publisher = publisher;
    if (wikipediaArticle) submission.wikipediaArticle = wikipediaArticle;
    if (category) submission.category = category;

    await submission.save();
    await submission.populate('submitter', 'username country');

    // Invalidate caches
    await cacheService.invalidateSubmissions();
    await cacheService.invalidateCountry(submission.country);
    await cacheService.del(cacheService.submissionKey(submission._id));

    res.status(200).json({
      success: true,
      submission
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete submission (only by submitter if pending)
// @route   DELETE /api/submissions/:id
// @access  Private
export const deleteSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return next(new AppError('Submission not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
    }

    // Check if user is the submitter or admin
    if (String(submission.submitter) !== String(req.user.id) && req.user.role !== 'admin') {
      return next(new AppError('Not authorized to delete this submission', 403, ErrorCodes.UNAUTHORIZED_ACCESS));
    }

    await submission.deleteOne();

    // Invalidate caches
    await cacheService.invalidateSubmissions();
    await cacheService.invalidateCountry(submission.country);
    await cacheService.del(cacheService.submissionKey(req.params.id));

    res.status(200).json({
      success: true,
      message: 'Submission deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify submission (verifier/admin only)
// @route   PUT /api/submissions/:id/verify
// @access  Private (verifier, admin)
export const verifySubmission = async (req, res, next) => {
  try {
    const { status, credibility, verifierNotes } = req.body;

    let submission = await Submission.findById(req.params.id);

    if (!submission) {
      return next(new AppError('Submission not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
    }

    if (submission.status !== 'pending') {
      return next(new AppError('Submission has already been verified', 400, ErrorCodes.SUBMISSION_LOCKED));
    }

    if (status === 'rejected') {
      submission.status = 'rejected';
    } else if (status === 'approved' && credibility) {
      submission.status = 'approved';
      submission.credibility = credibility;
    } else if (status === 'approved' && !credibility) {
      return next(new AppError('Credibility rating is required for approved submissions', 400, ErrorCodes.INVALID_INPUT));
    } else {
      return next(new AppError('Invalid status provided', 400, ErrorCodes.INVALID_INPUT));
    }

    submission.verifier = req.user.id;
    submission.verifierNotes = verifierNotes;
    submission.verifiedAt = new Date();

    await submission.save();

    if (status === 'approved') {
      const points = credibility === 'credible' ? 25 : 10;
      await User.findByIdAndUpdate(submission.submitter, { $inc: { points } });
    }

    await User.findByIdAndUpdate(req.user.id, { $inc: { points: 5 } });

    // Badges for the submitter and verifier
    await awardEarnedBadgesSafely(submission.submitter);
    const newBadges = await awardEarnedBadgesSafely(req.user.id);

    await submission.populate([
      { path: 'submitter', select: 'username country' },
      { path: 'verifier', select: 'username country' }
    ]);

    // Invalidate caches
    await cacheService.invalidateSubmissions();
    await cacheService.invalidateCountry(submission.country);
    await cacheService.invalidateUsers();
    await cacheService.del(cacheService.submissionKey(submission._id));

    res.status(200).json({
      success: true,
      submission,
      newBadges
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get submissions pending verification for user's country
// @route   GET /api/submissions/pending/country
// @access  Private (verifier, admin)
export const getPendingSubmissionsForCountry = async (req, res, next) => {
  try {
    const { page, limit, skip } = paginate(req.query);

    const where = { status: 'pending' };
    if (req.user.role !== 'admin') {
      where.country = req.user.country;
    }

    const [docs, count] = await Promise.all([
      Submission.find(where)
        .populate('submitter', 'username country')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Submission.countDocuments(where)
    ]);

    listResponse(res, docs, count, page, limit);
  } catch (error) {
    next(error);
  }
};

// @desc    Get submission statistics
// @route   GET /api/submissions/stats
// @access  Public
export const getSubmissionStats = async (req, res, next) => {
  try {
    const { country } = req.query;
    const where = country ? { country } : {};

    // Aggregate statistics
    const statusStats = await Submission.aggregate([
      { $match: where },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const categoryStats = await Submission.aggregate([
      { $match: where },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    const topCountries = await Submission.aggregate([
      { $match: where },
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const stats = {
      total: await Submission.countDocuments(where),
      pending: 0,
      approved: 0,
      rejected: 0,
      primary: 0,
      secondary: 0,
      unreliable: 0
    };

    statusStats.forEach(({ _id, count }) => {
      if (_id) stats[_id] = count;
    });

    categoryStats.forEach(({ _id, count }) => {
      if (_id) stats[_id] = count;
    });

    res.status(200).json({
      success: true,
      stats,
      topCountries
    });
  } catch (error) {
    next(error);
  }
};

// Helper: Get Verifier Email based on Country
const getVerifierEmail = (country) => {
  const verifiers = {
    'Ghana': process.env.GHANA_VERIFIER_EMAIL,
    'Nigeria': process.env.NIGERIA_VERIFIER_EMAIL,
  };

  return verifiers[country] || process.env.ADMIN_EMAIL || 'admin@wikisourceverifier.org';
};
