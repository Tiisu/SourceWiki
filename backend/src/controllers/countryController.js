import CountryStats from '../models/CountryStats.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';

// Temporary stub responses during migration
const migrationStub = (req, res) => {
  res.status(503).json({
    success: false,
    message: 'This endpoint is being migrated to MongoDB. Coming soon!'
  });
};

export default class CountryController {
  static getCountries = migrationStub;
  static getCountryStats = migrationStub;
  static getCountry = migrationStub;
  static createCountry = migrationStub;
  static updateCountry = migrationStub;
  static deleteCountry = migrationStub;
  static updateCountryStats = migrationStub;
  static getCountrySubmissions = migrationStub;
  static assignVerifier = migrationStub;
  static removeVerifier = migrationStub;
  static getCountryVerifiers = migrationStub;
}
