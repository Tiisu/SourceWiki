import mongoose from 'mongoose';
import User from '../models/User.js';
import Submission from '../models/Submission.js';
import CountryStats from '../models/CountryStats.js';

export default class SystemController {
  static async getSystemHealth(req, res, next) {
    try {
      const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
      
      // Get basic counts
      const [userCount, submissionCount] = await Promise.all([
        User.countDocuments(),
        Submission.countDocuments()
      ]);
      
      res.status(200).json({
        success: true,
        system: {
          status: 'operational',
          database: dbStatus,
          timestamp: new Date().toISOString(),
          stats: {
            users: userCount,
            submissions: submissionCount
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSystemStats(req, res, next) {
    try {
      const [
        totalUsers,
        totalSubmissions,
        totalCountries,
        recentSubmissions
      ] = await Promise.all([
        User.countDocuments(),
        Submission.countDocuments(),
        CountryStats.countDocuments(),
        Submission.find()
          .sort({ createdAt: -1 })
          .limit(10)
          .populate('submitter', 'username')
      ]);

      res.status(200).json({
        success: true,
        stats: {
          totalUsers,
          totalSubmissions,
          totalCountries,
          recentSubmissions
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSystemLogs(req, res, next) {
    // Basic implementation - logs would typically come from external service
    res.status(200).json({
      success: true,
      logs: [],
      message: 'System logs endpoint - implement with external logging service'
    });
  }

  static async maintainDatabase(req, res, next) {
    res.status(503).json({
      success: false,
      message: 'Database maintenance endpoint not yet implemented for MongoDB'
    });
  }

  static async backupDatabase(req, res, next) {
    res.status(503).json({
      success: false,
      message: 'Database backup should be configured in MongoDB Atlas or use mongodump'
    });
  }
}
