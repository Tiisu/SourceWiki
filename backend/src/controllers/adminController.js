import User from '../models/User.js';
import Submission from '../models/Submission.js';
import CountryStats from '../models/CountryStats.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';

export default class AdminController {
  static async getDashboardStats(req, res, next) {
    try {
      const [
        totalUsers,
        totalSubmissions,
        pendingSubmissions,
        totalCountries
      ] = await Promise.all([
        User.countDocuments(),
        Submission.countDocuments(),
        Submission.countDocuments({ status: 'pending' }),
        CountryStats.countDocuments()
      ]);

      res.json({
        success: true,
        data: {
          totalUsers,
          totalSubmissions,
          pendingSubmissions,
          totalCountries
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getDashboard(req, res, next) {
    try {
      const stats = await AdminController.getDashboardStats(req, res, next);
      
      const recentSubmissions = await Submission.find()
        .populate('userId', 'username email')
        .populate('verifiedBy', 'username')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();

      const recentUsers = await User.find()
        .select('-password')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();

      res.json({
        success: true,
        data: {
          stats,
          recentSubmissions,
          recentUsers
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAnalytics(req, res, next) {
    try {
      const { startDate, endDate } = req.query;
      const dateFilter = {};
      
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) dateFilter.$lte = new Date(endDate);

      const submissionsByStatus = await Submission.aggregate([
        ...(Object.keys(dateFilter).length > 0 ? [{ $match: { createdAt: dateFilter } }] : []),
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);

      const submissionsByCountry = await Submission.aggregate([
        ...(Object.keys(dateFilter).length > 0 ? [{ $match: { createdAt: dateFilter } }] : []),
        { $group: { _id: '$countryCode', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);

      const topContributors = await Submission.aggregate([
        ...(Object.keys(dateFilter).length > 0 ? [{ $match: { createdAt: dateFilter } }] : []),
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
            count: 1
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          submissionsByStatus,
          submissionsByCountry,
          topContributors
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getUsers(req, res, next) {
    try {
      const { page = 1, limit = 20, role, search } = req.query;
      const skip = (page - 1) * limit;
      
      const filter = {};
      if (role) filter.role = role;
      if (search) {
        filter.$or = [
          { username: new RegExp(search, 'i') },
          { email: new RegExp(search, 'i') }
        ];
      }

      const [users, total] = await Promise.all([
        User.find(filter)
          .select('-password')
          .skip(skip)
          .limit(parseInt(limit))
          .sort({ createdAt: -1 })
          .lean(),
        User.countDocuments(filter)
      ]);

      res.json({
        success: true,
        data: {
          users,
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateUser(req, res, next) {
    try {
      const { userId } = req.params;
      const updates = req.body;

      // Prevent password updates through this endpoint
      delete updates.password;
      delete updates._id;

      const user = await User.findByIdAndUpdate(
        userId,
        { $set: updates },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
      }

      res.json({
        success: true,
        data: { user }
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteUser(req, res, next) {
    try {
      const { userId } = req.params;

      const user = await User.findByIdAndDelete(userId);

      if (!user) {
        throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
      }

      // Optionally delete or reassign user's submissions
      await Submission.deleteMany({ userId });

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSubmissions(req, res, next) {
    try {
      const { page = 1, limit = 20, status, countryCode } = req.query;
      const skip = (page - 1) * limit;
      
      const filter = {};
      if (status) filter.status = status;
      if (countryCode) filter.countryCode = countryCode;

      const [submissions, total] = await Promise.all([
        Submission.find(filter)
          .populate('userId', 'username email')
          .populate('verifiedBy', 'username')
          .skip(skip)
          .limit(parseInt(limit))
          .sort({ createdAt: -1 })
          .lean(),
        Submission.countDocuments(filter)
      ]);

      res.json({
        success: true,
        data: {
          submissions,
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async overrideSubmission(req, res, next) {
    try {
      const { submissionId } = req.params;
      const { status, verificationNotes } = req.body;

      const submission = await Submission.findByIdAndUpdate(
        submissionId,
        {
          status,
          verifiedBy: req.user.userId,
          verificationDate: new Date(),
          verificationNotes
        },
        { new: true }
      ).populate('userId', 'username email');

      if (!submission) {
        throw new AppError('Submission not found', 404, ErrorCodes.SUBMISSION_NOT_FOUND);
      }

      res.json({
        success: true,
        data: { submission }
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateSubmission(req, res, next) {
    try {
      const { submissionId } = req.params;
      const updates = req.body;

      delete updates._id;
      delete updates.userId;

      const submission = await Submission.findByIdAndUpdate(
        submissionId,
        { $set: updates },
        { new: true, runValidators: true }
      ).populate('userId', 'username email');

      if (!submission) {
        throw new AppError('Submission not found', 404, ErrorCodes.SUBMISSION_NOT_FOUND);
      }

      res.json({
        success: true,
        data: { submission }
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteSubmission(req, res, next) {
    try {
      const { submissionId } = req.params;

      const submission = await Submission.findByIdAndDelete(submissionId);

      if (!submission) {
        throw new AppError('Submission not found', 404, ErrorCodes.SUBMISSION_NOT_FOUND);
      }

      res.json({
        success: true,
        message: 'Submission deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCountries(req, res, next) {
    try {
      const { page = 1, limit = 50 } = req.query;
      const skip = (page - 1) * limit;

      const [countries, total] = await Promise.all([
        CountryStats.find()
          .skip(skip)
          .limit(parseInt(limit))
          .sort({ totalSubmissions: -1 })
          .lean(),
        CountryStats.countDocuments()
      ]);

      res.json({
        success: true,
        data: {
          countries,
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateCountry(req, res, next) {
    try {
      const { countryCode } = req.params;
      const updates = req.body;

      delete updates._id;
      delete updates.countryCode;

      const country = await CountryStats.findOneAndUpdate(
        { countryCode },
        { $set: updates },
        { new: true, runValidators: true }
      );

      if (!country) {
        throw new AppError('Country not found', 404, ErrorCodes.COUNTRY_NOT_FOUND);
      }

      res.json({
        success: true,
        data: { country }
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteCountry(req, res, next) {
    try {
      const { countryCode } = req.params;

      const country = await CountryStats.findOneAndDelete({ countryCode });

      if (!country) {
        throw new AppError('Country not found', 404, ErrorCodes.COUNTRY_NOT_FOUND);
      }

      res.json({
        success: true,
        message: 'Country deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSystemLogs(req, res, next) {
    try {
      // System logs could be stored in a separate collection
      // For now, return recent activity from submissions and users
      const recentActivity = await Submission.find()
        .populate('userId', 'username')
        .populate('verifiedBy', 'username')
        .sort({ createdAt: -1 })
        .limit(50)
        .select('status userId verifiedBy createdAt verificationDate')
        .lean();

      res.json({
        success: true,
        data: { logs: recentActivity }
      });
    } catch (error) {
      next(error);
    }
  }
}
