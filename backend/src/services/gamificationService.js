import config from '../config/config.js';
import { mongoose } from '../config/database.js';
import User from '../models/User.js';
import Submission from '../models/Submission.js';

/**
 * Earned-badge rules.
 *
 * Each rule has a stable `id`, the `name`/`icon` stored on the user, and an
 * `earned(stats)` predicate. `stats` is what loadStats() returns:
 *   points              - the user's current points
 *   submissions         - references the user has submitted
 *   credibleSubmissions - of those, approved and rated "credible"
 *   reviews             - submissions the user has verified (approved/rejected)
 *
 * To add a badge, add a rule here. Badges are never revoked.
 */
export const BADGE_RULES = [
  {
    id: 'first-steps',
    name: 'First Steps',
    icon: '🎯',
    description: 'Submitted your first reference',
    earned: (stats) => stats.submissions >= 1
  },
  {
    id: 'contributor',
    name: 'Contributor',
    icon: '📚',
    description: 'Submitted 10 references',
    earned: (stats) => stats.submissions >= 10
  },
  {
    id: 'credible-source',
    name: 'Credible Source',
    icon: '⭐',
    description: 'Had 5 submissions approved as credible',
    earned: (stats) => stats.credibleSubmissions >= 5
  },
  {
    id: 'guardian',
    name: 'Guardian',
    icon: '🛡️',
    description: 'Reviewed 10 submissions',
    earned: (stats) => stats.reviews >= 10
  },
  {
    id: 'expert',
    name: 'Expert',
    icon: '🎓',
    description: 'Reached 500 points',
    earned: (stats) => stats.points >= 500
  },
  {
    id: 'top-contributor',
    name: 'Top Contributor',
    icon: '🏆',
    description: 'Reached 1000 points',
    earned: (stats) => stats.points >= 1000
  }
];

const loadStats = async (user, session) => {
  const [submissions, credibleSubmissions, reviews] = await Promise.all([
    Submission.countDocuments({ submitter: user._id }).session(session || null),
    Submission.countDocuments({
      submitter: user._id,
      status: 'approved',
      credibility: 'credible'
    }).session(session || null),
    Submission.countDocuments({ verifier: user._id }).session(session || null)
  ]);

  return { points: user.points, submissions, credibleSubmissions, reviews };
};

/** Rules the user qualifies for but does not hold yet (matched by id or name). */
export const findNewBadges = (stats, currentBadges = [], rules = BADGE_RULES) => {
  const heldIds = new Set(currentBadges.map((badge) => badge.id).filter(Boolean));
  const heldNames = new Set(currentBadges.map((badge) => badge.name));

  return rules
    .filter((rule) => !heldIds.has(rule.id) && !heldNames.has(rule.name) && rule.earned(stats))
    .map(({ id, name, icon }) => ({ id, name, icon }));
};

// MongoDB transactions are simpler - we don't need the SQLite workaround
/**
 * Grant every badge the user has earned and does not already hold.
 *
 * Uses MongoDB transactions to ensure consistency.
 *
 * @param {string} userId
 * @returns {Promise<Array<{id: string, name: string, icon: string}>>} badges granted by this call
 */
export const awardEarnedBadges = async (userId) => {
  if (!userId) return [];

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const user = await User.findById(userId).session(session);
    if (!user) {
      await session.abortTransaction();
      return [];
    }

    const stats = await loadStats(user, session);
    const newBadges = findNewBadges(stats, user.badges);
    if (newBadges.length === 0) {
      await session.abortTransaction();
      return [];
    }

    // Add new badges (Mongoose pre-save hook stamps earnedAt)
    user.badges.push(...newBadges);
    await user.save({ session });

    await session.commitTransaction();
    return newBadges;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Controller-friendly wrapper: a badge failure must never fail the request
 * that triggered it.
 */
export const awardEarnedBadgesSafely = async (userId) => {
  try {
    return await awardEarnedBadges(userId);
  } catch (error) {
    console.error(`Badge awarding failed for user ${userId}:`, error);
    return [];
  }
};
