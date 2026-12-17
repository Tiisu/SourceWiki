import dotenv from 'dotenv';

dotenv.config();

// On Toolforge, ToolsDB credentials are provided to the tool as
// TOOL_TOOLSDB_USER / TOOL_TOOLSDB_PASSWORD, and every database name
// must be prefixed with "<user>__".
const toolsdbUser = process.env.TOOL_TOOLSDB_USER;

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  // MongoDB connection string
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/sourcewiki',
  // Development defaults; override in production via environment variables
  jwtSecret: (() => {
    // CRITICAL: Fail fast in production if JWT_SECRET is not set
    if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
      throw new Error('FATAL: JWT_SECRET must be set in production environment');
    }
    return process.env.JWT_SECRET || 'dev_jwt_secret_change_me';
  })(),
  jwtExpire: process.env.JWT_EXPIRE || '30d',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  wikimedia: {
    clientId: process.env.WIKIMEDIA_CLIENT_ID,
    clientSecret: process.env.WIKIMEDIA_CLIENT_SECRET,
    redirectUri: process.env.WIKIMEDIA_REDIRECT_URI || 'http://localhost:5000/api/auth/wikimedia/callback',
    baseUrl: 'https://meta.wikimedia.org'
  },
};

export default config;
