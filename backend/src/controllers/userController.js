import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { ErrorCodes } from '../utils/errorCodes.js';

// Temporary stub responses during migration
const migrationStub = (req, res) => {
  res.status(503).json({
    success: false,
    message: 'This endpoint is being migrated to MongoDB. Please use auth endpoints for now.',
    availableEndpoints: [
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET /api/auth/me',
      'POST /api/submissions (create)',
      'GET /api/submissions (list)',
      'GET /api/submissions/:id (get one)'
    ]
  });
};

export const getUserProfile = migrationStub;
export const getLeaderboard = migrationStub;
export const getUsers = migrationStub;
export const awardBadge = migrationStub;
export const updateUserRole = migrationStub;
export const deactivateUser = migrationStub;
export const activateUser = migrationStub;
