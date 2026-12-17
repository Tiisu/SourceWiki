# MongoDB Migration Testing Checklist

This document provides a comprehensive testing plan for the MongoDB migration to ensure all functionality works correctly.

## Prerequisites
- Local MongoDB running on `mongodb://localhost:27017/sourcewiki`
- Backend server running on `http://localhost:5000`
- Run `npm run seed` to create test users (development only)

## Test Users
```
Admin:        username: admin,       password: admin123
Verifier:     username: verifier,    password: verifier123
Contributor:  username: contributor, password: contributor123
Test User:    username: testuser,    password: password123
```

## 1. Authentication Endpoints ✅

### 1.1 Registration
- [ ] POST `/api/auth/register` with valid data
- [ ] Verify user is created in MongoDB
- [ ] Verify password is hashed (not plaintext)
- [ ] Test duplicate username/email rejection
- [ ] Test input validation (missing fields, invalid email)

### 1.2 Login
- [ ] POST `/api/auth/login` with correct credentials
- [ ] Verify JWT token is returned
- [ ] Verify refresh token is stored
- [ ] Test NoSQL injection prevention (try `{"$ne": null}` as username)
- [ ] Test incorrect password
- [ ] Test non-existent user

### 1.3 Token Management
- [ ] POST `/api/auth/refresh` with valid refresh token
- [ ] Test expired refresh token rejection
- [ ] POST `/api/auth/logout` clears tokens

### 1.4 OAuth (Wikimedia)
- [ ] GET `/api/auth/wikimedia` initiates OAuth flow
- [ ] GET `/api/auth/wikimedia/callback` handles callback
- [ ] Verify OAuth user creation/login

## 2. User Endpoints

### 2.1 Profile Management
- [ ] GET `/api/users/profile` returns current user
- [ ] PUT `/api/users/profile` updates profile fields
- [ ] Test unauthorized access (no token)
- [ ] Test profile update validation

### 2.2 Password Management
- [ ] PUT `/api/users/password` changes password
- [ ] Verify old password is required
- [ ] Verify new password is hashed
- [ ] Test with incorrect old password

### 2.3 Gamification
- [ ] GET `/api/users/gamification` returns points and badges
- [ ] Verify badges match earned criteria
- [ ] Test concurrent badge awarding (should not duplicate)

## 3. Submission Endpoints

### 3.1 Create Submission
- [ ] POST `/api/submissions` creates new submission
- [ ] Verify submission is stored with correct user reference
- [ ] Test required fields validation
- [ ] Test country code validation

### 3.2 List Submissions
- [ ] GET `/api/submissions` returns paginated submissions
- [ ] Test filtering by status (`?status=pending`)
- [ ] Test filtering by country (`?countryCode=GH`)
- [ ] Test pagination (`?page=2&limit=10`)

### 3.3 Submission Details
- [ ] GET `/api/submissions/:id` returns single submission
- [ ] Verify user and verifier are populated
- [ ] Test non-existent submission ID

### 3.4 Update Submission
- [ ] PUT `/api/submissions/:id` updates submission (owner only)
- [ ] Test unauthorized update (different user)
- [ ] Test updating verified submissions (should fail)

### 3.5 Delete Submission
- [ ] DELETE `/api/submissions/:id` deletes submission (owner/admin only)
- [ ] Test unauthorized deletion

### 3.6 Verification (Verifier/Admin)
- [ ] POST `/api/submissions/:id/verify` approves submission
- [ ] POST `/api/submissions/:id/verify` rejects submission
- [ ] Verify status update and verifiedBy reference
- [ ] Test non-verifier attempting verification

## 4. Country Endpoints

### 4.1 Country Statistics
- [ ] GET `/api/countries` returns all countries
- [ ] Verify totalSubmissions counts are correct
- [ ] Test pagination

### 4.2 Country Details
- [ ] GET `/api/countries/:code` returns country details
- [ ] Verify submission counts by status
- [ ] Test non-existent country code

### 4.3 Country Rankings
- [ ] GET `/api/countries/rankings` returns sorted countries
- [ ] Test sorting by different metrics
- [ ] Verify top contributors are included

### 4.4 Country Updates (via submissions)
- [ ] Create submission for country "GH"
- [ ] Verify CountryStats.totalSubmissions increments
- [ ] Approve submission
- [ ] Verify CountryStats.approvedSubmissions increments

## 5. Admin Endpoints (Admin Role Required)

### 5.1 Dashboard
- [ ] GET `/api/admin/dashboard/stats` returns aggregate stats
- [ ] Verify counts match database
- [ ] GET `/api/admin/dashboard` returns recent activity

### 5.2 Analytics
- [ ] GET `/api/admin/analytics` returns submission breakdown
- [ ] Test date filtering (`?startDate=2024-01-01&endDate=2024-12-31`)
- [ ] Verify aggregation pipelines work

### 5.3 User Management
- [ ] GET `/api/admin/users` lists all users
- [ ] Test search (`?search=admin`)
- [ ] Test role filter (`?role=verifier`)
- [ ] PUT `/api/admin/users/:id` updates user
- [ ] DELETE `/api/admin/users/:id` deletes user
- [ ] Verify user submissions are deleted on user deletion

### 5.4 Submission Management
- [ ] GET `/api/admin/submissions` lists all submissions
- [ ] POST `/api/admin/submissions/:id/override` overrides status
- [ ] PUT `/api/admin/submissions/:id` updates submission
- [ ] DELETE `/api/admin/submissions/:id` deletes submission

### 5.5 Country Management
- [ ] GET `/api/admin/countries` lists all countries
- [ ] PUT `/api/admin/countries/:code` updates country
- [ ] DELETE `/api/admin/countries/:code` deletes country

### 5.6 System Logs
- [ ] GET `/api/admin/logs` returns recent activity

## 6. Reports Endpoints

### 6.1 Overall Statistics
- [ ] GET `/api/reports/stats` returns overall system stats
- [ ] Verify approval rate calculation

### 6.2 Overview Report
- [ ] GET `/api/reports/overview` returns trends and rankings
- [ ] Test date filtering
- [ ] Verify top contributors aggregation

### 6.3 Country Report
- [ ] GET `/api/reports/country/:code` returns country-specific report
- [ ] Verify status breakdown
- [ ] Verify top contributors for country

### 6.4 User Report
- [ ] GET `/api/reports/user/:id` returns user-specific report
- [ ] Verify submission stats
- [ ] Verify countries contributed count

### 6.5 Comparisons and Trends
- [ ] GET `/api/reports/country-comparison?countries=GH,NG,KE` compares countries
- [ ] GET `/api/reports/trends?granularity=day` returns trend analysis
- [ ] Test different granularities (day, week, month)

### 6.6 Performance Reports
- [ ] GET `/api/reports/verifier-performance` returns verifier stats
- [ ] Verify approval rate calculations
- [ ] GET `/api/reports/user-activity` returns user activity breakdown

### 6.7 Export
- [ ] GET `/api/reports/export?type=overall&format=json` exports data
- [ ] Test different report types (countries, users, submissions)

## 7. System Endpoints

### 7.1 Health Check
- [ ] GET `/api/system/health` returns system status
- [ ] Verify MongoDB connection status
- [ ] Verify memory and uptime stats

### 7.2 Database Status
- [ ] GET `/api/system/db-status` returns database info
- [ ] Verify collection counts

### 7.3 Cache Management
- [ ] GET `/api/system/cache/stats` returns cache statistics
- [ ] DELETE `/api/system/cache` clears cache
- [ ] Verify cache is actually cleared

### 7.4 Maintenance
- [ ] POST `/api/system/maintenance` runs database maintenance
- [ ] Verify country stats are updated
- [ ] Verify old refresh tokens are cleaned

### 7.5 Backup Information
- [ ] GET `/api/system/backup` returns backup recommendations
- [ ] Verify helpful information is provided

## 8. Security Tests

### 8.1 Input Sanitization
- [ ] Test all endpoints with NoSQL injection attempts
  - `{"$ne": null}`
  - `{"$gt": ""}`
  - `{$where: "this.password == 'test'"}`
- [ ] Verify all inputs are properly sanitized/validated

### 8.2 Authentication & Authorization
- [ ] Test all protected endpoints without token (should return 401)
- [ ] Test admin endpoints with non-admin token (should return 403)
- [ ] Test verifier endpoints with contributor token (should return 403)

### 8.3 Production Guards
- [ ] Set `NODE_ENV=production` with no JWT_SECRET (should fail to start)
- [ ] Try running `npm run seed` in production mode (should exit with error)

## 9. Concurrency Tests

### 9.1 Badge Awarding
- [ ] Trigger badge awarding for same user concurrently (multiple browser tabs)
- [ ] Verify no duplicate badges are awarded
- [ ] Test with script: submit 10 references rapidly for same user

### 9.2 Submission Creation
- [ ] Create multiple submissions simultaneously
- [ ] Verify all submissions are created correctly
- [ ] Verify country stats are updated correctly

## 10. Data Integrity Tests

### 10.1 References and Relationships
- [ ] Delete user, verify submissions reference is handled
- [ ] Delete submission, verify country stats update
- [ ] Verify populate() works for all relationships (userId, verifiedBy)

### 10.2 Cascading Updates
- [ ] Approve submission, verify country stats increment
- [ ] Reject submission, verify country stats are correct
- [ ] Update user role, verify permissions change

## 11. Performance Tests

### 11.1 Pagination
- [ ] Test with large datasets (100+ submissions)
- [ ] Verify pagination performance
- [ ] Test skip/limit calculations

### 11.2 Aggregation Pipelines
- [ ] Test reports with large date ranges
- [ ] Verify aggregation performance
- [ ] Test complex queries (trends, analytics)

### 11.3 Indexes
- [ ] Verify queries use indexes (use `.explain()` in mongo shell)
- [ ] Test queries on indexed fields (countryCode, status, userId)

## 12. Error Handling

### 12.1 Invalid Inputs
- [ ] Test all endpoints with invalid/missing parameters
- [ ] Verify appropriate error codes (400, 404, 422)
- [ ] Verify error messages are helpful

### 12.2 Database Errors
- [ ] Test behavior when MongoDB is down
- [ ] Test behavior with invalid MongoDB URI
- [ ] Verify graceful error handling

## 13. Migration-Specific Tests

### 13.1 Data Models
- [ ] Verify User model matches old schema
- [ ] Verify Submission model matches old schema
- [ ] Verify CountryStats model matches old schema
- [ ] Check for any missing fields

### 13.2 Backward Compatibility
- [ ] Verify API responses match old format
- [ ] Check for breaking changes in endpoints
- [ ] Test with existing frontend (if available)

## Running Tests

### Manual Testing
```bash
# Start MongoDB
mongod --dbpath /path/to/data

# Seed database
npm run seed

# Start server
npm start

# Use Postman/Insomnia/curl to test endpoints
```

### Automated Tests (if available)
```bash
# Run integration tests
npm test

# Run specific test suites
npm test -- auth.test.js
npm test -- submissions.test.js
```

## Test Results Documentation

Create a test results document with:
- Date of testing
- Environment details (OS, MongoDB version, Node version)
- Results for each section (✅ Pass / ❌ Fail)
- Any issues discovered
- Performance metrics

## Success Criteria

All tests in sections 1-8 must pass before considering the migration complete.
Sections 9-13 should have no critical failures.

---

**Note**: This checklist should be used in conjunction with automated tests. Manual testing is recommended for critical paths and edge cases.
