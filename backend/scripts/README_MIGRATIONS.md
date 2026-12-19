# Database Migration Scripts

## Overview
This directory contains manual migration scripts for schema changes that cannot be handled by `sequelize.sync()`.

## Why Manual Migrations?
The backend uses `sequelize.sync()` in `connectDB()`, which:
- **Creates** tables that don't exist
- **Does NOT alter** existing tables
- **Does NOT add** new columns to existing tables

For production databases with existing data, manual migration scripts are required.

## Available Migrations

### 1. add-normalized-url-column.js
**Purpose**: Adds the `normalizedUrl` column for duplicate URL detection

**What it does**:
1. Adds `normalizedUrl` column to `submissions` table
2. Creates an index on `normalizedUrl` for fast lookups
3. Backfills `normalizedUrl` for all existing submissions
4. Attempts to create a unique constraint (database-dependent)

**When to run**: Before deploying duplicate URL detection feature

**How to run**:
```bash
cd backend
node scripts/add-normalized-url-column.js
```

**Expected output**:
```
Starting migration: add normalizedUrl column...
Adding normalizedUrl column...
✓ normalizedUrl column added
Creating index on normalizedUrl...
✓ Index created

Backfilling normalizedUrl for existing submissions...
Found 150 submissions to backfill

Backfill complete:
  ✓ Success: 148
  ✗ Failed: 2

Failed submissions:
  - ID abc123: not-a-valid-url (Invalid URL: Invalid URL)
  - ID def456: malformed-url (Invalid URL: Invalid URL)

Checking for unique constraint...
Note: Database does not support partial indexes.
      Duplicate prevention will be handled via application logic.
      (This is expected for SQLite)

✓ Migration completed successfully!
```

**Safe to re-run**: Yes, the script checks if the column/index already exists

**Rollback**: Not provided (would require manual SQL)

## Running Migrations

### Development (SQLite)
```bash
cd backend
node scripts/add-normalized-url-column.js
```

### Production (MySQL/MariaDB/PostgreSQL)
```bash
# Review the script first
cat backend/scripts/add-normalized-url-column.js

# Backup your database
mysqldump -u user -p database > backup.sql

# Run the migration
NODE_ENV=production node backend/scripts/add-normalized-url-column.js

# Verify the changes
# (Check that normalizedUrl column exists and is populated)
```

## Database Compatibility

### SQLite
- ✓ Column addition works
- ✓ Index creation works
- ✗ Partial unique indexes not supported (handled in application code)

### MySQL/MariaDB
- ✓ Column addition works
- ✓ Index creation works
- ? Partial unique indexes (depends on version)

### PostgreSQL
- ✓ Column addition works
- ✓ Index creation works
- ✓ Partial unique indexes supported

## Troubleshooting

### Migration fails with "column already exists"
- **Cause**: Migration was already run
- **Solution**: Safe to ignore, migration is idempotent

### Backfill fails for some submissions
- **Cause**: Invalid URLs in existing data
- **Solution**: Review failed submissions and either:
  - Fix the URLs manually in the database
  - Delete invalid submissions
  - Accept that they won't have normalized URLs (won't be detected as duplicates)

### Cannot add unique constraint
- **Cause**: Duplicate normalized URLs already exist
- **Solution**: 
  1. Find duplicates: `SELECT normalizedUrl, COUNT(*) FROM submissions WHERE status IN ('pending', 'approved') GROUP BY normalizedUrl HAVING COUNT(*) > 1`
  2. Resolve duplicates manually (keep one, delete/reject others)
  3. Re-run migration

## Best Practices

1. **Always backup before running migrations**
2. **Test migrations on a copy of production data**
3. **Review migration script before running**
4. **Monitor the output for errors**
5. **Verify changes after migration**
6. **Document any manual steps taken**

## Future Migrations

When adding new migrations:
1. Create a new script in this directory
2. Name it descriptively: `verb-noun.js` (e.g., `add-user-preferences-table.js`)
3. Make it idempotent (safe to re-run)
4. Add documentation to this README
5. Test on a database copy first
6. Include rollback instructions if possible
