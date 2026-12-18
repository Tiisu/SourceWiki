/**
 * Migration Script: Convert country names to country codes in submissions
 * 
 * This script updates existing submissions that have full country names
 * (e.g., "Ghana", "Nigeria") to use country codes (e.g., "GH", "NG").
 * 
 * Usage:
 *   node scripts/migrate-country-names-to-codes.js
 */

import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Country name to code mapping
const COUNTRY_NAME_TO_CODE = {
  // African Countries
  'Ghana': 'GH',
  'Nigeria': 'NG',
  'Kenya': 'KE',
  'South Africa': 'ZA',
  'Egypt': 'EG',
  'Ethiopia': 'ET',
  'Morocco': 'MA',
  'Tunisia': 'TN',
  'Uganda': 'UG',
  'Tanzania': 'TZ',
  'Rwanda': 'RW',
  'Mozambique': 'MZ',
  'Madagascar': 'MG',
  
  // Other Countries
  'United States': 'US',
  'United Kingdom': 'GB',
  'Canada': 'CA',
  'Australia': 'AU',
  'Germany': 'DE',
  'France': 'FR',
  'Spain': 'ES',
  'Italy': 'IT',
  'Japan': 'JP',
  'India': 'IN',
  'Brazil': 'BR',
  'Mexico': 'MX',
  'South Korea': 'KR',
  'China': 'CN'
};

// Initialize Sequelize
const sequelize = new Sequelize({
  dialect: process.env.DB_DIALECT || 'sqlite',
  storage: process.env.DB_STORAGE || './dev.sqlite',
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  logging: false
});

async function migrateCountryNamesToCodes() {
  try {
    console.log('🔄 Starting migration: Converting country names to codes...\n');

    // Test database connection
    await sequelize.authenticate();
    console.log('✅ Database connection established\n');

    // Get all submissions
    const [submissions] = await sequelize.query(
      'SELECT id, country FROM submissions'
    );

    console.log(`📊 Found ${submissions.length} submissions\n`);

    let updatedCount = 0;
    let skippedCount = 0;
    const updates = [];

    // Process each submission
    for (const submission of submissions) {
      const { id, country } = submission;

      // Check if country is already a code (2 uppercase letters)
      if (/^[A-Z]{2}$/.test(country)) {
        skippedCount++;
        continue;
      }

      // Try to find matching country code
      const countryCode = COUNTRY_NAME_TO_CODE[country];

      if (countryCode) {
        updates.push({ id, oldValue: country, newValue: countryCode });
        updatedCount++;
      } else {
        console.log(`⚠️  Warning: No mapping found for country "${country}" (ID: ${id})`);
      }
    }

    // Show preview of changes
    if (updates.length > 0) {
      console.log('📝 Changes to be made:');
      console.log('─'.repeat(60));
      updates.forEach(({ id, oldValue, newValue }) => {
        console.log(`  ID ${id}: "${oldValue}" → "${newValue}"`);
      });
      console.log('─'.repeat(60));
      console.log('');

      // Perform updates
      console.log('🔄 Applying updates...\n');

      for (const { id, newValue } of updates) {
        await sequelize.query(
          'UPDATE submissions SET country = ? WHERE id = ?',
          {
            replacements: [newValue, id],
            type: Sequelize.QueryTypes.UPDATE
          }
        );
      }
    }

    // Summary
    console.log('\n✅ Migration completed!');
    console.log('═'.repeat(60));
    console.log(`  Total submissions: ${submissions.length}`);
    console.log(`  Updated: ${updatedCount}`);
    console.log(`  Already codes: ${skippedCount}`);
    console.log(`  Warnings: ${submissions.length - updatedCount - skippedCount}`);
    console.log('═'.repeat(60));

    // Verify results
    console.log('\n🔍 Verifying results...');
    const [verifySubmissions] = await sequelize.query(
      'SELECT country, COUNT(*) as count FROM submissions GROUP BY country ORDER BY count DESC'
    );

    console.log('\nCountry distribution after migration:');
    console.log('─'.repeat(40));
    verifySubmissions.forEach(({ country, count }) => {
      const isCode = /^[A-Z]{2}$/.test(country);
      const status = isCode ? '✅' : '⚠️';
      console.log(`  ${status} ${country}: ${count} submission(s)`);
    });
    console.log('─'.repeat(40));

    await sequelize.close();
    console.log('\n✅ Database connection closed');
    console.log('🎉 Migration successful!\n');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
migrateCountryNamesToCodes();
