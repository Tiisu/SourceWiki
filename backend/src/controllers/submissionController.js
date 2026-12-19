import { fn, col, literal, Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import Submission, { includeSubmitter, includeVerifier } from '../models/Submission.js';
import User from '../models/User.js';
import { isUuid, paginate, searchAny } from '../models/helpers.js';
import { countWhen } from '../models/queries.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';
import { sendEmail } from '../services/emailService.js';
import cacheService from '../services/cacheService.js';
import { awardEarnedBadgesSafely } from '../services/gamificationService.js';
import { normalizeUrl } from '../utils/urlNormalizer.js';



// Sort orders for the public list (?sort=). The date is when the source was
// verified, falling back to when it was submitted for unreviewed ones. The id
// comes last so rows with the same value keep a stable order across pages.
const SUBMISSION_SORTS = {
  'date-desc': [['verifiedAt', 'DESC'], ['createdAt', 'DESC'], ['id', 'ASC']],
  'date-asc': [['verifiedAt', 'ASC'], ['createdAt', 'ASC'], ['id', 'ASC']],
  'title-asc': [[fn('lower', col('Submission.title')), 'ASC'], ['id', 'ASC']],
  'title-desc': [[fn('lower', col('Submission.title')), 'DESC'], ['id', 'ASC']]
};

const listResponse = (res, { rows, count }, page, limit) =>
  res.status(200).json({
    success: true,
    count: rows.length,
    total: count,
    page,
    pages: Math.ceil(count / limit),
    submissions: rows
  });

// @desc    Create new submission
// @route   POST /api/submissions
// @access  Private (contributors only)
export const createSubmission = async (req, res, next) => {
  try {
    // Verifiers review sources, so they should not submit them
    if (req.user.role === 'verifier' || req.user.role === 'admin') {
      return next(new AppError('Verifiers and admins cannot submit sources', 403, ErrorCodes.UNAUTHORIZED_ACCESS));
    }

    const { url, title, publisher, country, category, wikipediaArticle, fileType, fileName } = req.body;

    // Normalize URL and handle errors
    let normalizedInputUrl;
    try {
      normalizedInputUrl = normalizeUrl(url);
    } catch (error) {
      return next(new AppError('Invalid URL format', 400, ErrorCodes.INVALID_INPUT));
    }

    // Use transaction to prevent race conditions between duplicate check and insert
    const transaction = await sequelize.transaction();

    try {
      // Check for duplicate URLs (normalized comparison)
      // Only check against pending and approved submissions
      // Lock the rows to prevent concurrent submissions of the same URL
      const existingSubmission = await Submission.findOne({
        where: {
          normalizedUrl: normalizedInputUrl,
          status: { [Op.in]: ['pending', 'approved'] }
        },
        include: [includeSubmitter(['username'])],
        lock: transaction.LOCK.UPDATE,
        transaction
      });

      if (existingSubmission) {
        await transaction.rollback();
        return res.status(409).json({
          success: false,
          message: 'This URL has already been submitted',
          errorCode: ErrorCodes.DUPLICATE_SUBMISSION,
          existingSubmission: {
            id: existingSubmission.id,
            title: existingSubmission.title,
            status: existingSubmission.status,
            url: existingSubmission.url,
            submitter: existingSubmission.submitterUser?.username,
            createdAt: existingSubmission.createdAt
          }
        });
      }

      // Create the submission within the transaction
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
      }, { transaction });

      // Email is included so we can send the notification
      const populatedSubmission = await Submission.findByPk(submission.id, {
        include: [includeSubmitter(['username', 'country', 'email'])],
        transaction
      });

      // Commit the transaction before sending emails/notifications
      await transaction.commit();

      // --- EMAIL NOTIFICATION LOGIC START ---
      try {
        const submitterEmail = populatedSubmission.submitterUser.email;
        const submitterName = populatedSubmission.submitterUser.username;
        const countryDisplayName = getCountryDisplayName(country);

        // Email A: Notify Submitter
        const submitterHtml = `
          <h3>Hello ${submitterName},</h3>
          <p>Your submission for <strong>${title}</strong> has been received.</p>
          <p>It is now pending review by a verifier for <strong>${countryDisplayName}</strong>.</p>
          <p>Best,<br>WikiSourceVerifier Team</p>
        `;

        // Email B: Notify Verifier
        const verifierEmail = getVerifierEmail(country);
        const verifierHtml = `
          <h3>New Submission Pending Review</h3>
          <p>User <strong>${submitterName}</strong> submitted a new source for <strong>${countryDisplayName}</strong>.</p>
          <p>Please log in to verify.</p>
        `;

        // Send both emails (allSettled so one failure doesn't stop the other)
        await Promise.allSettled([
          sendEmail(submitterEmail, "Submission Received", submitterHtml),
          sendEmail(verifierEmail, `Action Required: New Submission for ${countryDisplayName}`, verifierHtml)
        ]);
      } catch (emailErr) {
        // Log error but don't fail the request
        console.error("Email notification failed:", emailErr);
      }
      // --- EMAIL NOTIFICATION LOGIC END ---

      // Invalidate submission caches
      await cacheService.invalidateSubmissions();
      await cacheService.invalidateCountry(country);

      res.status(201).json({
        success: true,
        submission: populatedSubmission
      });
    } catch (transactionError) {
      // Rollback transaction on any error
      await transaction.rollback();
      throw transactionError;
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get all submissions with filters
// @route   GET /api/submissions
// @access  Public
export const getSubmissions = async (req, res, next) => {
  try {
    const { country, category, status, search, submitter, credibility, fileType, sort } = req.query;
    const { page, limit, offset } = paginate(req.query);

    const where = {};
    if (country) where.country = country;
    // A malformed id can't match anyone: return no results instead of a database error
    if (submitter) where.submitter = isUuid(submitter) ? submitter : null;
    if (category) where.category = category;
    if (status) where.status = status;
    if (credibility) where.credibility = credibility;
    if (fileType) where.fileType = fileType;
    if (search) Object.assign(where, searchAny(['title', 'publisher'], search));

    const result = await Submission.findAndCountAll({
      where,
      include: [includeSubmitter(['username', 'country']), includeVerifier(['username', 'country'])],
      // Newest submissions first unless a sort is asked for
      order: SUBMISSION_SORTS[sort] ?? [['createdAt', 'DESC']],
      offset,
      limit,
      distinct: true
    });

    listResponse(res, result, page, limit);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single submission
// @route   GET /api/submissions/:id
// @access  Public
export const getSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findByPk(req.params.id, {
      include: [
        includeSubmitter(['username', 'country', 'role', 'points', 'badges']),
        includeVerifier(['username', 'country', 'role'])
      ]
    });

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
    const { page, limit, offset } = paginate(req.query);

    const result = await Submission.findAndCountAll({
      where: { submitter: req.user.id },
      include: [includeVerifier(['username', 'country'])],
      order: [['createdAt', 'DESC']],
      offset,
      limit,
      distinct: true
    });

    listResponse(res, result, page, limit);
  } catch (error) {
    next(error);
  }
};

// @desc    Update submission (only by submitter before verification)
// @route   PUT /api/submissions/:id
// @access  Private
export const updateSubmission = async (req, res, next) => {
  try {
    let submission = await Submission.findByPk(req.params.id);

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
    const updates = Object.fromEntries(
      Object.entries({ title, publisher, wikipediaArticle, category }).filter(([, v]) => v !== undefined)
    );

    await submission.update(updates);

    submission = await Submission.findByPk(submission.id, {
      include: [includeSubmitter(['username', 'country'])]
    });

    // Invalidate caches
    await cacheService.invalidateSubmissions();
    await cacheService.invalidateCountry(submission.country);
    await cacheService.del(cacheService.submissionKey(submission.id));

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
    const submission = await Submission.findByPk(req.params.id);

    if (!submission) {
      return next(new AppError('Submission not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
    }

    // Check if user is the submitter or admin
    if (String(submission.submitter) !== String(req.user.id) && req.user.role !== 'admin') {
      return next(new AppError('Not authorized to delete this submission', 403, ErrorCodes.UNAUTHORIZED_ACCESS));
    }

    // Contributors can only delete submissions that haven't been reviewed yet;
    // otherwise they could delete an approved one and keep its points.
    // Admins can delete any submission.
    if (submission.status !== 'pending' && req.user.role !== 'admin') {
      return next(new AppError('Only pending submissions can be deleted', 400, ErrorCodes.SUBMISSION_LOCKED));
    }

    await submission.destroy();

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

    let submission = await Submission.findByPk(req.params.id);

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

    // Use transaction to ensure submission update and point awards are atomic
    const transaction = await sequelize.transaction();
    
    try {
      // Save submission
      await submission.save({ transaction });

      // Award points to submitter only if approved
      if (status === 'approved') {
        const points = credibility === 'credible' ? 25 : 10;
        await User.increment({ points }, { where: { id: submission.submitter }, transaction });
      }

      // Verifier always gets points for reviewing
      await User.increment({ points: 5 }, { where: { id: req.user.id }, transaction });

      // Commit transaction
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }

    // Award badges based on updated points (after transaction completes)
    if (status === 'approved') {
      await awardEarnedBadgesSafely(submission.submitter);
    }
    const newBadges = await awardEarnedBadgesSafely(req.user.id);

    // Reload submission with associations
    submission = await Submission.findByPk(submission.id, {
      include: [includeSubmitter(['username', 'country']), includeVerifier(['username', 'country'])]
    });

    // Invalidate caches (always needed since verifier gets points and submission changes)
    await cacheService.invalidateSubmissions();
    await cacheService.invalidateCountry(submission.country);
    await cacheService.invalidateUsers(); // Leaderboard changed (verifier points)
    await cacheService.del(cacheService.submissionKey(submission.id));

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
    const { page, limit, offset } = paginate(req.query);

    const where = { status: 'pending' };
    if (req.user.role !== 'admin') {
      where.country = req.user.country;
    }

    const result = await Submission.findAndCountAll({
      where,
      include: [includeSubmitter(['username', 'country'])],
      order: [['createdAt', 'DESC']],
      offset,
      limit,
      distinct: true
    });

    listResponse(res, result, page, limit);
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

    const [totals] = await Submission.findAll({
      where,
      attributes: [
        [fn('COUNT', col('id')), 'total'],
        countWhen('status', 'pending'),
        countWhen('status', 'approved'),
        countWhen('status', 'rejected'),
        countWhen('category', 'primary'),
        countWhen('category', 'secondary'),
        countWhen('category', 'unreliable')
      ],
      raw: true
    });

    const topCountries = await Submission.findAll({
      where,
      attributes: ['country', [fn('COUNT', col('id')), 'count']],
      group: ['country'],
      order: [[literal('count'), 'DESC']],
      limit: 10,
      raw: true
    });

    const stats = Object.fromEntries(
      ['total', 'pending', 'approved', 'rejected', 'primary', 'secondary', 'unreliable']
        .map((key) => [key, Number(totals?.[key]) || 0])
    );

    res.status(200).json({
      success: true,
      stats,
      topCountries: topCountries.map(({ country: name, count }) => ({ _id: name, count: Number(count) }))
    });
  } catch (error) {
    next(error);
  }
};

// Helper: Get Verifier Email based on Country Code
const getVerifierEmail = (countryCode) => {
  const verifiers = {
    'GH': process.env.GHANA_VERIFIER_EMAIL,
    'NG': process.env.NIGERIA_VERIFIER_EMAIL,
    'KE': process.env.KENYA_VERIFIER_EMAIL,
    'ZA': process.env.SOUTH_AFRICA_VERIFIER_EMAIL,
    'EG': process.env.EGYPT_VERIFIER_EMAIL,
    'ET': process.env.ETHIOPIA_VERIFIER_EMAIL,
  };

  // Return specific verifier or fallback to Admin Email (or a default)
  return verifiers[countryCode] || process.env.ADMIN_EMAIL || 'admin@wikisourceverifier.org';
};

// Helper: Resolve country code to display name for emails
const getCountryDisplayName = (countryCode) => {
  const countryNames = {
    // African Countries
    'GH': 'Ghana',
    'NG': 'Nigeria',
    'KE': 'Kenya',
    'ZA': 'South Africa',
    'EG': 'Egypt',
    'ET': 'Ethiopia',
    'MA': 'Morocco',
    'TN': 'Tunisia',
    'UG': 'Uganda',
    'TZ': 'Tanzania',
    'RW': 'Rwanda',
    'MZ': 'Mozambique',
    'MG': 'Madagascar',
    
    // Other Countries
    'US': 'United States',
    'GB': 'United Kingdom',
    'CA': 'Canada',
    'AU': 'Australia',
    'DE': 'Germany',
    'FR': 'France',
    'ES': 'Spain',
    'IT': 'Italy',
    'JP': 'Japan',
    'IN': 'India',
    'BR': 'Brazil',
    'MX': 'Mexico',
    'KR': 'South Korea',
    'CN': 'China'
  };

  return countryNames[countryCode] || countryCode;
};

// @desc    Check if URL is already submitted
// @route   POST /api/submissions/check-duplicate
// @access  Private
export const checkDuplicateUrl = async (req, res, next) => {
  try {
    const { url } = req.body;

    if (!url) {
      return next(new AppError('URL is required', 400, ErrorCodes.INVALID_INPUT));
    }

    let normalizedInputUrl;
    try {
      normalizedInputUrl = normalizeUrl(url);
    } catch (error) {
      return next(new AppError('Invalid URL format', 400, ErrorCodes.INVALID_INPUT));
    }

    // Check for duplicate URLs (normalized comparison)
    // Only check against pending and approved submissions
    const existingSubmission = await Submission.findOne({
      where: {
        normalizedUrl: normalizedInputUrl,
        status: { [Op.in]: ['pending', 'approved'] }
      },
      include: [includeSubmitter(['username'])]
    });

    if (existingSubmission) {
      return res.status(200).json({
        success: true,
        isDuplicate: true,
        existingSubmission: {
          id: existingSubmission.id,
          title: existingSubmission.title,
          status: existingSubmission.status,
          url: existingSubmission.url,
          submitter: existingSubmission.submitterUser?.username,
          createdAt: existingSubmission.createdAt
        }
      });
    }

    res.status(200).json({
      success: true,
      isDuplicate: false
    });
  } catch (error) {
    next(error);
  }
};
