import User from '../models/User.js';
import Submission from '../models/Submission.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';

// Temporary stub responses during migration
const migrationStub = (req, res) => {
  res.status(503).json({
    success: false,
    message: 'Reports endpoints are being migrated to MongoDB. Coming soon!'
  });
};

export default class ReportsController {
  static getOverallStats = migrationStub;
  static getOverviewReport = migrationStub;
  static getCountryReport = migrationStub;
  static getUserReport = migrationStub;
  static getCountryComparison = migrationStub;
  static getTrendAnalysis = migrationStub;
  static getVerifierPerformance = migrationStub;
  static getUserActivity = migrationStub;
  static exportReport = migrationStub;
}
