import User from '../models/User.js';
import Submission from '../models/Submission.js';
import CountryStats from '../models/CountryStats.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';

// Temporary stub responses during migration
const migrationStub = (req, res) => {
  res.status(503).json({
    success: false,
    message: 'Admin endpoints are being migrated to MongoDB. Coming soon!'
  });
};

export default class AdminController {
  static async getDashboardStats(req, res, next) {
    return migrationStub(req, res);
  }

  static async getDashboard(req, res, next) {
    return migrationStub(req, res);
  }

  static async getAnalytics(req, res, next) {
    return migrationStub(req, res);
  }

  static async getUsers(req, res, next) {
    return migrationStub(req, res);
  }

  static async updateUser(req, res, next) {
    return migrationStub(req, res);
  }

  static async deleteUser(req, res, next) {
    return migrationStub(req, res);
  }

  static async getSubmissions(req, res, next) {
    return migrationStub(req, res);
  }

  static async overrideSubmission(req, res, next) {
    return migrationStub(req, res);
  }

  static async updateSubmission(req, res, next) {
    return migrationStub(req, res);
  }

  static async deleteSubmission(req, res, next) {
    return migrationStub(req, res);
  }

  static async getCountries(req, res, next) {
    return migrationStub(req, res);
  }

  static async updateCountry(req, res, next) {
    return migrationStub(req, res);
  }

  static async deleteCountry(req, res, next) {
    return migrationStub(req, res);
  }

  static async getSystemLogs(req, res, next) {
    return migrationStub(req, res);
  }
}
