import express from 'express';
import {
  createSubmission,
  getSubmissions,
  getSubmission,
  getMySubmissions,
  updateSubmission,
  deleteSubmission,
  verifySubmission,
  getPendingSubmissionsForCountry,
  getSubmissionStats,
  checkDuplicateUrl
} from '../controllers/submissionController.js';
import { protect, authorize } from '../middleware/auth.js';
import { submissionValidation, submissionUpdateValidation, submissionListValidation, verificationValidation, validate } from '../middleware/validator.js';
import { 
  cacheMiddleware, 
  submissionListCacheKey, 
  submissionStatsCacheKey,
  submissionCacheKey
} from '../middleware/cache.js';

const router = express.Router();

// Cache GET requests for 5 minutes (300 seconds)
router.route('/')
  .get(submissionListValidation, validate, cacheMiddleware(300, submissionListCacheKey), getSubmissions)
  .post(protect, submissionValidation, validate, createSubmission);

router.get('/stats', cacheMiddleware(300, submissionStatsCacheKey), getSubmissionStats);
router.get('/my/submissions', protect, getMySubmissions);
router.get('/pending/country', protect, authorize('verifier', 'admin'), getPendingSubmissionsForCountry);
router.post('/check-duplicate', protect, checkDuplicateUrl);

router.route('/:id')
  .get(cacheMiddleware(300, submissionCacheKey), getSubmission)
  .put(protect, submissionUpdateValidation, validate, updateSubmission)
  .delete(protect, deleteSubmission);

router.put('/:id/verify', protect, authorize('verifier', 'admin'), verificationValidation, validate, verifySubmission);

export default router;
