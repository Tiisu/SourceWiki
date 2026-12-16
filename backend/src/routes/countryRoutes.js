import express from 'express';
import CountryController from '../controllers/countryController.js';
import { protect, authorize } from '../middleware/auth.js';
import { cacheMiddleware, countryStatsCacheKey, countrySubmissionsCacheKey, countryListCacheKey } from '../middleware/cache.js';

const router = express.Router();

// Public routes with caching
router.get('/', cacheMiddleware(600, countryListCacheKey), CountryController.getCountries); // Cache for 10 minutes
router.get('/:code/stats', cacheMiddleware(300, countryStatsCacheKey), CountryController.getCountryStats);
router.get('/:code/submissions', cacheMiddleware(300, countrySubmissionsCacheKey), CountryController.getCountrySubmissions);

// Protected routes (admin only)
router.use(protect);
router.use(authorize('admin'));

router.post('/', CountryController.createCountry);
router.put('/:code', CountryController.updateCountry);
router.delete('/:code', CountryController.deleteCountry);
router.post('/:code/update-stats', CountryController.updateCountryStats);
router.post('/:code/assign-verifier', CountryController.assignVerifier);
router.post('/:code/remove-verifier', CountryController.removeVerifier);

export default router;