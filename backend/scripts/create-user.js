#!/usr/bin/env node
/**
 * Create (or update) local user accounts for development.
 *
 *   npm run seed:users
 *       Creates three demo accounts, one per role:
 *         demo_contributor, demo_verifier, demo_admin
 *       Password: DEMO_PASSWORD from .env, or "password123".
 *
 *   npm run create-user -- --username ama --email ama@example.com \
 *       --password secret123 --country GH --role admin
 *       Creates one account. If the username already exists, its role,
 *       country, email and password are updated instead.
 *
 * Options: --username, --email, --password, --country (2-letter code,
 * default GH), --role (contributor | verifier | admin, default contributor).
 *
 * Uses the database configured in backend/.env (SQLite or MariaDB).
 * Refuses to run in production.
 */
import { parseArgs } from 'node:util';
import config from '../src/config/config.js';
import { sequelize } from '../src/config/database.js';
import User from '../src/models/User.js';

const ROLES = ['contributor', 'verifier', 'admin'];

if (config.nodeEnv === 'production' || process.env.TOOL_TOOLSDB_USER) {
  console.error('Refusing to run: this script is for local development only.');
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    demo: { type: 'boolean', default: false },
    username: { type: 'string' },
    email: { type: 'string' },
    password: { type: 'string' },
    country: { type: 'string', default: 'GH' },
    role: { type: 'string', default: 'contributor' },
    help: { type: 'boolean', short: 'h', default: false }
  }
});

const usage = () => {
  console.log(`Usage:
  npm run seed:users
  npm run create-user -- --username NAME --email EMAIL --password PASS [--country GH] [--role contributor|verifier|admin]`);
};

if (values.help) {
  usage();
  process.exit(0);
}

const demoPassword = process.env.DEMO_PASSWORD || 'password123';

const accounts = values.demo
  ? ROLES.map((role) => ({
      username: `demo_${role}`,
      email: `demo_${role}@example.com`,
      password: demoPassword,
      country: 'GH',
      role
    }))
  : [{
      username: values.username,
      email: values.email,
      password: values.password,
      country: values.country.toUpperCase(),
      role: values.role
    }];

for (const account of accounts) {
  if (!account.username || !account.email || !account.password) {
    console.error('--username, --email and --password are required.');
    usage();
    process.exit(1);
  }
  if (!ROLES.includes(account.role)) {
    console.error(`Invalid role "${account.role}". Use one of: ${ROLES.join(', ')}.`);
    process.exit(1);
  }
}

try {
  await sequelize.authenticate();
  await sequelize.sync(); // create tables on a fresh database

  for (const account of accounts) {
    const existing = await User.findOne({ where: { username: account.username } });
    if (existing) {
      // Setting the password marks it changed, so the model re-hashes it
      await existing.update(account);
      console.log(`Updated  ${account.username} (${account.role}, ${account.country})`);
    } else {
      await User.create(account);
      console.log(`Created  ${account.username} (${account.role}, ${account.country})`);
    }
  }

  console.log(`\nLog in at http://localhost:3000/auth with the username and password above${
    values.demo ? ` ("${demoPassword}")` : ''
  }.`);
} catch (error) {
  const details = error.errors?.map((e) => e.message).join('; ');
  console.error(`Failed: ${details || error.message}`);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
