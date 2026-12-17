import CountryStats from '../models/CountryStats.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { paginate, searchAny } from '../models/helpers.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';
import cacheService from '../services/cacheService.js';

export default class CountryController {
  static async getCountries(req, res, next) {
    try {
      const { page, limit, skip } = paginate(req.query);
      const { sortBy = 'submissions', search } = req.query;

      const where = search ? searchAny(['countryName', 'countryCode'], search) : {};

      const sortOptions = {
        submissions: { 'statistics.totalSubmissions': -1 },
        verified: { 'statistics.verifiedSources': -1 },
        name: { countryName: 1 }
      };

      const [docs, total] = await Promise.all([
        CountryStats.find(where)
          .sort(sortOptions[sortBy] || sortOptions.submissions)
          .skip(skip)
          .limit(limit),
        CountryStats.countDocuments(where)
      ]);

      res.status(200).json({
        success: true,
        count: docs.length,
        total,
        page,
        pages: Math.ceil(total / limit),
        countries: docs
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCountryStats(req, res, next) {
    try {
      const { code } = req.params;
      const country = await CountryStats.findOne({ countryCode: code.toUpperCase() });

      if (!country) {
        return next(new AppError('Country not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
      }

      res.status(200).json({
        success: true,
        country
      });
    } catch (error) {
      next(error);
    }
  }

  static async createCountry(req, res, next) {
    try {
      const { countryCode, countryName } = req.body;

      const existing = await CountryStats.findOne({ countryCode: countryCode.toUpperCase() });
      if (existing) {
        return next(new AppError('Country already exists', 400, ErrorCodes.INVALID_INPUT));
      }

      const country = await CountryStats.create({
        countryCode: countryCode.toUpperCase(),
        countryName
      });

      await cacheService.invalidateCountries();

      res.status(201).json({
        success: true,
        country
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateCountry(req, res, next) {
    try {
      const { code } = req.params;
      const updates = req.body;

      const country = await CountryStats.findOneAndUpdate(
        { countryCode: code.toUpperCase() },
        updates,
        { new: true, runValidators: true }
      );

      if (!country) {
        return next(new AppError('Country not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
      }

      await cacheService.invalidateCountry(code);

      res.status(200).json({
        success: true,
        country
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteCountry(req, res, next) {
    try {
      const { code } = req.params;

      const country = await CountryStats.findOneAndDelete({ countryCode: code.toUpperCase() });

      if (!country) {
        return next(new AppError('Country not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
      }

      await cacheService.invalidateCountries();

      res.status(200).json({
        success: true,
        message: 'Country deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateCountryStats(req, res, next) {
    try {
      const { code } = req.params;

      const country = await CountryStats.findOne({ countryCode: code.toUpperCase() });

      if (!country) {
        return next(new AppError('Country not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
      }

      await country.updateStats();

      await cacheService.invalidateCountry(code);

      res.status(200).json({
        success: true,
        country,
        message: 'Country statistics updated successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCountrySubmissions(req, res, next) {
    try {
      const { code } = req.params;
      const { status, category } = req.query;
      const { page, limit, skip } = paginate(req.query);

      const where = { country: code.toUpperCase() };
      if (status) where.status = status;
      if (category) where.category = category;

      const [docs, total] = await Promise.all([
        Submission.find(where)
          .populate('submitter', 'username country')
          .populate('verifier', 'username country')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        Submission.countDocuments(where)
      ]);

      res.status(200).json({
        success: true,
        count: docs.length,
        total,
        page,
        pages: Math.ceil(total / limit),
        submissions: docs
      });
    } catch (error) {
      next(error);
    }
  }

  static async assignVerifier(req, res, next) {
    try {
      const { code } = req.params;
      const { userId } = req.body;

      const [country, user] = await Promise.all([
        CountryStats.findOne({ countryCode: code.toUpperCase() }),
        User.findById(userId)
      ]);

      if (!country) {
        return next(new AppError('Country not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
      }

      if (!user) {
        return next(new AppError('User not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
      }

      // Check if already assigned
      const alreadyAssigned = country.verifiers.some(
        (v) => v.userId && v.userId.toString() === userId
      );

      if (alreadyAssigned) {
        return next(new AppError('User is already a verifier for this country', 400, ErrorCodes.INVALID_INPUT));
      }

      country.verifiers.push({
        userId: user._id,
        username: user.username,
        email: user.email,
        assignedDate: new Date()
      });

      await country.save();

      await cacheService.invalidateCountry(code);

      res.status(200).json({
        success: true,
        country,
        message: 'Verifier assigned successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async removeVerifier(req, res, next) {
    try {
      const { code } = req.params;
      const { userId } = req.body;

      const country = await CountryStats.findOne({ countryCode: code.toUpperCase() });

      if (!country) {
        return next(new AppError('Country not found', 404, ErrorCodes.RESOURCE_NOT_FOUND));
      }

      country.verifiers = country.verifiers.filter(
        (v) => v.userId && v.userId.toString() !== userId
      );

      await country.save();

      await cacheService.invalidateCountry(code);

      res.status(200).json({
        success: true,
        country,
        message: 'Verifier removed successfully'
      });
    } catch (error) {
      next(error);
    }
  }
}
