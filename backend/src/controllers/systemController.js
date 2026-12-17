import mongoose from 'mongoose';
import User from '../models/User.js';
import Submission from '../models/Submission.js';
import CountryStats from '../models/CountryStats.js';

export default class SystemController {
  static async getSystemHealth(req, res, next) {
    try {
      const healthData = {
        timestamp: new Date(),
        status: 'healthy',
        database: 'connected',
        issues: []
      };

      // Check database connectivity
      try {
        if (mongoose.connection.readyState !== 1) {
          healthData.status = 'unhealthy';
          healthData.database = 'disconnected';
          healthData.issues.push('Database connection failed');
        }
      } catch (error) {
        healthData.status = 'unhealthy';
        healthData.database = 'disconnected';
        healthData.issues.push('Database connection failed');
      }

      // Pending submissions older than 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const oldPendingCount = await Submission.countDocuments({
        status: 'pending',
        createdAt: { $lt: thirtyDaysAgo }
      });
      
      if (oldPendingCount > 0) {
        healthData.issues.push(`${oldPendingCount} submissions pending for over 30 days`);
      }

      // Countries with submissions but no verifiers
      const countriesWithoutVerifiers = await CountryStats.countDocuments({
        activeVerifiers: 0,
        totalSubmissions: { $gt: 0 }
      });
      
      if (countriesWithoutVerifiers > 0) {
        healthData.issues.push(`${countriesWithoutVerifiers} countries with submissions but no verifiers`);
      }

      // Admins active in the last 30 days
      const activeAdmins = await User.countDocuments({
        role: 'admin',
        isActive: true,
        updatedAt: { $gt: thirtyDaysAgo }
      });
      
      if (activeAdmins === 0) {
        healthData.issues.push('No active admins in the last 30 days');
      }

      if (healthData.issues.length > 0 && healthData.status === 'healthy') {
        healthData.status = 'warning';
      }

      res.json(healthData);
    } catch (error) {
      console.error('Health check error:', error);
      res.status(503).json({
        status: 'unhealthy',
        timestamp: new Date(),
        error: 'Health check failed'
      });
    }
  }

  static async getSystemStats(req, res, next) {
    try {
      const [
        totalUsers,
        activeUsers,
        totalSubmissions,
        pendingSubmissions,
        totalCountries,
        activeCountries
      ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
        Submission.countDocuments(),
        Submission.countDocuments({ status: 'pending' }),
        CountryStats.countDocuments(),
        CountryStats.countDocuments({ totalSubmissions: { $gt: 0 } })
      ]);

      res.json({
        users: {
          total: totalUsers,
          active: activeUsers,
          inactive: totalUsers - activeUsers
        },
        submissions: {
          total: totalSubmissions,
          pending: pendingSubmissions,
          processed: totalSubmissions - pendingSubmissions
        },
        countries: {
          total: totalCountries,
          active: activeCountries,
          inactive: totalCountries - activeCountries
        },
        system: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          timestamp: new Date()
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSystemLogs(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const skip = (page - 1) * limit;
      
      const filter = {};
      if (req.query.startDate || req.query.endDate) {
        filter.createdAt = {};
        if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
        if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
      }

      // Recent submission activity, presented as logs
      const [recentActivities, total] = await Promise.all([
        Submission.find(filter)
          .select('id title status createdAt verificationDate countryCode userId verifiedBy')
          .populate('userId', 'username email country')
          .populate('verifiedBy', 'username email country')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Submission.countDocuments(filter)
      ]);

      const logs = recentActivities.map((submission) => ({
        timestamp: submission.createdAt,
        level: 'info',
        action: 'submission_created',
        details: {
          submissionId: submission.id || submission._id,
          title: submission.title,
          country: submission.countryCode,
          status: submission.status,
          submitter: submission.userId?.username,
          verifier: submission.verifiedBy?.username,
          verifiedAt: submission.verificationDate
        }
      }));

      res.json({
        success: true,
        data: {
          logs,
          pagination: {
            current: page,
            pages: Math.ceil(total / limit),
            total,
            limit
          }
        }
      });
    } catch (error) {
      next(error);
    }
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
