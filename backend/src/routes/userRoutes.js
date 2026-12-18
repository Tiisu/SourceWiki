import express from 'express';
import {
  getUserProfile,
  getLeaderboard,
  awardBadge,
  updateUserRole,
  getUsers,
  deactivateUser,
  activateUser,
  getBadgeRules
} from '../controllers/userController.js';
import { protect, authorize } from '../middleware/auth.js';
import { cacheMiddleware, leaderboardCacheKey, userProfileCacheKey } from '../middleware/cache.js';

const router = express.Router();

router.get('/leaderboard', cacheMiddleware(300, leaderboardCacheKey), getLeaderboard);
router.get('/badges/rules', cacheMiddleware(3600, () => 'badge-rules'), getBadgeRules);
router.get('/', protect, authorize('admin'), getUsers);
router.get('/:id', cacheMiddleware(300, userProfileCacheKey), getUserProfile);

router.post('/:id/badge', protect, authorize('admin'), awardBadge);
router.put('/:id/role', protect, authorize('admin'), updateUserRole);
router.put('/:id/deactivate', protect, authorize('admin'), deactivateUser);
router.put('/:id/activate', protect, authorize('admin'), activateUser);

export default router;
