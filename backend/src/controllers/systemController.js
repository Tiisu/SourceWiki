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
    try {
      const results = {
        timestamp: new Date(),
        operations: []
      };

      // Update all country statistics
      const countries = await CountryStats.find();
      for (const country of countries) {
        await country.updateStats();
        results.operations.push(`Updated stats for ${country.countryName}`);
      }

      // Clean up refresh tokens older than 7 days
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 7);
      
      const result = await User.updateMany(
        { 'refreshTokens.createdAt': { $lt: cutoffDate } },
        { $pull: { refreshTokens: { createdAt: { $lt: cutoffDate } } } }
      );

      if (result.modifiedCount > 0) {
        results.operations.push(`Cleaned up old refresh tokens for ${result.modifiedCount} users`);
      }

      res.json({
        success: true,
        message: 'Database maintenance completed',
        data: results
      });
    } catch (error) {
      next(error);
    }
  }

  static async backupDatabase(req, res, next) {
    try {
      // Note: Actual MongoDB backups should be done via mongodump or MongoDB Atlas automated backups
      // This endpoint provides information on backup recommendations
      res.json({
        success: true,
        timestamp: new Date(),
        status: 'info',
        message: 'For MongoDB backups, use one of the following methods',
        recommendations: [
          {
            method: 'mongodump',
            command: 'mongodump --uri="mongodb://localhost:27017/sourcewiki" --out=/backup/path',
            description: 'Command-line backup utility for MongoDB'
          },
          {
            method: 'MongoDB Atlas',
            description: 'Automated continuous backups with point-in-time recovery (if using Atlas)'
          },
          {
            method: 'File System Snapshot',
            description: 'Take a snapshot of the MongoDB data directory when database is stopped'
          }
        ],
        note: 'For production, configure automated backups through MongoDB Atlas or scheduled mongodump tasks'
      });
    } catch (error) {
      next(error);
    }
  }
}
