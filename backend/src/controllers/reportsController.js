import User from '../models/User.js';
import Submission from '../models/Submission.js';
import CountryStats from '../models/CountryStats.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';

export default class ReportsController {
  static async getOverallStats(req, res, next) {
    try {
      const [
        totalUsers,
        totalSubmissions,
        approvedSubmissions,
        pendingSubmissions,
        rejectedSubmissions,
        totalCountries
      ] = await Promise.all([
        User.countDocuments(),
        Submission.countDocuments(),
        Submission.countDocuments({ status: 'approved' }),
        Submission.countDocuments({ status: 'pending' }),
        Submission.countDocuments({ status: 'rejected' }),
        CountryStats.countDocuments()
      ]);

      res.json({
        success: true,
        data: {
          totalUsers,
          totalSubmissions,
          approvedSubmissions,
          pendingSubmissions,
          rejectedSubmissions,
          totalCountries,
          approvalRate: totalSubmissions > 0 
            ? ((approvedSubmissions / totalSubmissions) * 100).toFixed(2) 
            : 0
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getOverviewReport(req, res, next) {
    try {
      const { startDate, endDate } = req.query;
      const dateFilter = {};
      
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) dateFilter.$lte = new Date(endDate);

      const matchStage = Object.keys(dateFilter).length > 0 
        ? { $match: { createdAt: dateFilter } } 
        : null;

      const submissionTrends = await Submission.aggregate([
        ...(matchStage ? [matchStage] : []),
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]);

      const topCountries = await Submission.aggregate([
        ...(matchStage ? [matchStage] : []),
        { $group: { _id: '$countryCode', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);

      const topContributors = await Submission.aggregate([
        ...(matchStage ? [matchStage] : []),
        { $group: { _id: '$userId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $unwind: '$user' },
        {
          $project: {
            userId: '$_id',
            username: '$user.username',
            email: '$user.email',
            count: 1
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          submissionTrends,
          topCountries,
          topContributors
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCountryReport(req, res, next) {
    try {
      const { countryCode } = req.params;

      const country = await CountryStats.findOne({ countryCode });
      
      if (!country) {
        throw new AppError('Country not found', 404, ErrorCodes.COUNTRY_NOT_FOUND);
      }

      const submissions = await Submission.find({ countryCode })
        .populate('userId', 'username email')
        .populate('verifiedBy', 'username')
        .sort({ createdAt: -1 })
        .lean();

      const statusBreakdown = await Submission.aggregate([
        { $match: { countryCode } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);

      const topContributors = await Submission.aggregate([
        { $match: { countryCode } },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $unwind: '$user' },
        {
          $project: {
            userId: '$_id',
            username: '$user.username',
            count: 1
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          country,
          submissions,
          statusBreakdown,
          topContributors
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getUserReport(req, res, next) {
    try {
      const { userId } = req.params;

      const user = await User.findById(userId).select('-password');
      
      if (!user) {
        throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
      }

      const submissions = await Submission.find({ userId })
        .populate('verifiedBy', 'username')
        .sort({ createdAt: -1 })
        .lean();

      const stats = await Submission.aggregate([
        { $match: { userId: user._id } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            pending: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            }
          }
        }
      ]);

      const countriesContributed = await Submission.distinct('countryCode', { userId });

      res.json({
        success: true,
        data: {
          user,
          submissions,
          stats: stats[0] || { total: 0, approved: 0, pending: 0, rejected: 0 },
          countriesContributed: countriesContributed.length
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCountryComparison(req, res, next) {
    try {
      const { countries } = req.query; // comma-separated country codes
      
      if (!countries) {
        throw new AppError('Please provide country codes to compare', 400, ErrorCodes.VALIDATION_ERROR);
      }

      const countryCodes = countries.split(',').map(c => c.trim());

      const comparison = await CountryStats.find({
        countryCode: { $in: countryCodes }
      }).lean();

      const submissionStats = await Submission.aggregate([
        { $match: { countryCode: { $in: countryCodes } } },
        {
          $group: {
            _id: {
              countryCode: '$countryCode',
              status: '$status'
            },
            count: { $sum: 1 }
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          comparison,
          submissionStats
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getTrendAnalysis(req, res, next) {
    try {
      const { startDate, endDate, granularity = 'day' } = req.query;
      const dateFilter = {};
      
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) dateFilter.$lte = new Date(endDate);

      let groupBy;
      switch (granularity) {
        case 'month':
          groupBy = {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          };
          break;
        case 'week':
          groupBy = {
            year: { $year: '$createdAt' },
            week: { $week: '$createdAt' }
          };
          break;
        default: // day
          groupBy = {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          };
      }

      const trends = await Submission.aggregate([
        ...(Object.keys(dateFilter).length > 0 ? [{ $match: { createdAt: dateFilter } }] : []),
        {
          $group: {
            _id: groupBy,
            total: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            },
            pending: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
            }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]);

      res.json({
        success: true,
        data: { trends }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getVerifierPerformance(req, res, next) {
    try {
      const { startDate, endDate } = req.query;
      const dateFilter = {};
      
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) dateFilter.$lte = new Date(endDate);

      const performance = await Submission.aggregate([
        {
          $match: {
            verifiedBy: { $ne: null },
            ...(Object.keys(dateFilter).length > 0 ? { verificationDate: dateFilter } : {})
          }
        },
        {
          $group: {
            _id: '$verifiedBy',
            totalVerified: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'verifier'
          }
        },
        { $unwind: '$verifier' },
        {
          $project: {
            verifierId: '$_id',
            username: '$verifier.username',
            email: '$verifier.email',
            totalVerified: 1,
            approved: 1,
            rejected: 1,
            approvalRate: {
              $multiply: [
                { $divide: ['$approved', '$totalVerified'] },
                100
              ]
            }
          }
        },
        { $sort: { totalVerified: -1 } }
      ]);

      res.json({
        success: true,
        data: { performance }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getUserActivity(req, res, next) {
    try {
      const { startDate, endDate } = req.query;
      const dateFilter = {};
      
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) dateFilter.$lte = new Date(endDate);

      const activity = await Submission.aggregate([
        ...(Object.keys(dateFilter).length > 0 ? [{ $match: { createdAt: dateFilter } }] : []),
        {
          $group: {
            _id: '$userId',
            totalSubmissions: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            },
            pending: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
            },
            countriesContributed: { $addToSet: '$countryCode' }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $unwind: '$user' },
        {
          $project: {
            userId: '$_id',
            username: '$user.username',
            email: '$user.email',
            totalSubmissions: 1,
            approved: 1,
            rejected: 1,
            pending: 1,
            countriesCount: { $size: '$countriesContributed' },
            successRate: {
              $multiply: [
                { $divide: ['$approved', '$totalSubmissions'] },
                100
              ]
            }
          }
        },
        { $sort: { totalSubmissions: -1 } }
      ]);

      res.json({
        success: true,
        data: { activity }
      });
    } catch (error) {
      next(error);
    }
  }

  static async exportReport(req, res, next) {
    try {
      const { type, format = 'json' } = req.query;

      let data;
      
      switch (type) {
        case 'overall':
          data = await ReportsController.getOverallStats(req, res, next);
          break;
        case 'countries':
          data = await CountryStats.find().lean();
          break;
        case 'users':
          data = await User.find().select('-password').lean();
          break;
        case 'submissions':
          data = await Submission.find()
            .populate('userId', 'username email')
            .populate('verifiedBy', 'username')
            .lean();
          break;
        default:
          throw new AppError('Invalid report type', 400, ErrorCodes.VALIDATION_ERROR);
      }

      // For now, only JSON export is supported
      // CSV and other formats could be added with libraries like json2csv
      if (format === 'json') {
        res.json({
          success: true,
          data
        });
      } else {
        throw new AppError('Only JSON format is currently supported', 400, ErrorCodes.VALIDATION_ERROR);
      }
    } catch (error) {
      next(error);
    }
  }
}
