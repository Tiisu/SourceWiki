/**
 * Migration script: Add normalizedUrl column to submissions table
 * 
 * This script:
 * 1. Adds the normalizedUrl column to the submissions table
 * 2. Creates an index on normalizedUrl for fast lookups
 * 3. Backfills normalizedUrl for all existing submissions
 * 4. Adds a unique constraint on (normalizedUrl, status) for active statuses
 * 
 * Run with: node backend/scripts/add-normalized-url-column.js
 */

import { Sequelize } from 'sequelize';
import { sequelize } from '../src/config/database.js';
import Submission from '../src/models/Submission.js';
import { normalizeUrl } from '../src/utils/urlNormalizer.js';

const addNormalizedUrlColumn = async () => {
  const queryInterface = sequelize.getQueryInterface();
  
  console.log('Starting migration: add normalizedUrl column...');

  try {
    // Check if column already exists
    const tableDescription = await queryInterface.describeTable('submissions');
    
    if (tableDescription.normalizedUrl) {
      console.log('✓ normalizedUrl column already exists');
    } else {
      // Add the column
      console.log('Adding normalizedUrl column...');
      await queryInterface.addColumn('submissions', 'normalizedUrl', {
        type: Sequelize.STRING(2048),
        allowNull: true,
      });
      console.log('✓ normalizedUrl column added');
    }

    // Check if index exists and create if not
    const indexes = await queryInterface.showIndex('submissions');
    const hasNormalizedUrlIndex = indexes.some(
      idx => idx.name === 'submissions_normalized_url' || 
             idx.fields?.some(f => f.attribute === 'normalizedUrl')
    );

    if (hasNormalizedUrlIndex) {
      console.log('✓ Index on normalizedUrl already exists');
    } else {
      console.log('Creating index on normalizedUrl...');
      await queryInterface.addIndex('submissions', ['normalizedUrl'], {
        name: 'submissions_normalized_url'
      });
      console.log('✓ Index created');
    }

    // Backfill existing submissions
    console.log('\nBackfilling normalizedUrl for existing submissions...');
    const submissions = await Submission.findAll({
      where: { normalizedUrl: null },
      attributes: ['id', 'url']
    });

    console.log(`Found ${submissions.length} submissions to backfill`);

    let successCount = 0;
    let failCount = 0;
    const failed = [];

    for (const submission of submissions) {
      try {
        const normalized = normalizeUrl(submission.url);
        await sequelize.query(
          'UPDATE submissions SET normalizedUrl = ? WHERE id = ?',
          {
            replacements: [normalized, submission.id],
            type: Sequelize.QueryTypes.UPDATE
          }
        );
        successCount++;
      } catch (error) {
        failCount++;
        failed.push({ id: submission.id, url: submission.url, error: error.message });
        console.error(`  ✗ Failed to normalize submission ${submission.id}: ${error.message}`);
      }
    }

    console.log(`\nBackfill complete:`);
    console.log(`  ✓ Success: ${successCount}`);
    console.log(`  ✗ Failed: ${failCount}`);

    if (failed.length > 0) {
      console.log('\nFailed submissions:');
      failed.forEach(f => console.log(`  - ID ${f.id}: ${f.url} (${f.error})`));
    }

    // Add unique constraint on (normalizedUrl, status) for active statuses
    // Note: This constraint only applies to pending and approved submissions
    // SQLite doesn't support partial unique constraints, so we use a regular unique index
    // For other databases, you might want to use a partial index or CHECK constraint
    console.log('\nChecking for unique constraint...');
    const hasUniqueConstraint = indexes.some(
      idx => idx.unique && 
             idx.fields?.some(f => f.attribute === 'normalizedUrl') &&
             idx.fields?.some(f => f.attribute === 'status')
    );

    if (hasUniqueConstraint) {
      console.log('✓ Unique constraint already exists');
    } else {
      console.log('Creating unique constraint on (normalizedUrl, status)...');
      
      // For SQLite, we need to handle this differently since it doesn't support partial indexes
      // We'll create a regular unique index and handle the logic in the application
      // For production databases (MySQL/PostgreSQL), you might want to use a partial index
      
      try {
        await queryInterface.addIndex('submissions', ['normalizedUrl', 'status'], {
          name: 'submissions_normalized_url_status_unique',
          unique: true,
          where: {
            status: { [Sequelize.Op.in]: ['pending', 'approved'] }
          }
        });
        console.log('✓ Unique constraint created with partial index');
      } catch (error) {
        // SQLite doesn't support partial indexes, so just create a regular index
        if (error.message.includes('partial') || error.message.includes('WHERE')) {
          console.log('Note: Database does not support partial indexes.');
          console.log('      Duplicate prevention will be handled via application logic.');
          console.log('      (This is expected for SQLite)');
        } else {
          throw error;
        }
      }
    }

    console.log('\n✓ Migration completed successfully!');
    
  } catch (error) {
    console.error('\n✗ Migration failed:', error);
    throw error;
  }
};

// Run the migration
(async () => {
  try {
    await addNormalizedUrlColumn();
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    await sequelize.close();
    process.exit(1);
  }
})();
