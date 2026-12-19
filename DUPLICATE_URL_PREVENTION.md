# Duplicate URL Prevention Feature

## Overview
This feature prevents the same URL from being submitted multiple times by implementing intelligent URL normalization and duplicate detection.

## Implementation Details

### Backend Changes

#### 1. URL Normalization Utility (`backend/src/utils/urlNormalizer.js`)
- **Purpose**: Normalizes URLs for consistent duplicate detection
- **Normalization rules**:
  - Lowercase the host/domain
  - Remove trailing slashes (except root `/`)
  - Remove common tracking parameters (utm_*, fbclid, gclid, etc.)
  - Sort query parameters alphabetically
  - Preserve path case sensitivity (paths can be case-sensitive)
  - Preserve fragments and non-tracking parameters

#### 2. Database Schema Changes (`backend/src/models/Submission.js`)
- Added `normalizedUrl` field to store the normalized version of URLs
- Added database index on `normalizedUrl` for fast lookups
- Added `beforeValidate` hook to auto-populate `normalizedUrl` when a submission is created or updated

#### 3. Controller Changes (`backend/src/controllers/submissionController.js`)
- **`createSubmission`**: Now checks for duplicate URLs before creating a submission
  - Returns 409 Conflict if URL already exists (pending or approved)
  - Provides details about the existing submission
  - Only checks against pending and approved submissions (rejected can be resubmitted)
- **`checkDuplicateUrl`** (new endpoint): Allows frontend to check for duplicates before submission
  - POST `/api/submissions/check-duplicate`
  - Returns `isDuplicate: true/false` and existing submission details if duplicate

#### 4. Error Codes (`backend/src/utils/errorCodes.js`)
- Added `DUPLICATE_SUBMISSION` error code

### Frontend Changes

#### 1. API Integration (`frontend/src/lib/api.ts`)
- Added `submissionApi.checkDuplicate(url)` method

#### 2. Form Enhancement (`frontend/src/components/SubmissionFormContent.tsx`)
- Real-time duplicate detection with 800ms debounce
- Visual warning when duplicate is detected
- Shows existing submission details with link
- Allows user to review existing submission before deciding to proceed

### Testing

#### 1. Unit Tests (`backend/tests/unit/urlNormalizer.test.js`)
- 19 tests covering URL normalization edge cases
- Tests for case sensitivity, tracking parameters, trailing slashes, etc.

#### 2. Integration Tests (`backend/tests/integration/submissions.test.js`)
- 8 new tests for duplicate detection
- Tests for various normalization scenarios
- Tests for the check-duplicate endpoint
- All 70 submission tests pass

## Usage

### Backend API

#### Check for Duplicate
```http
POST /api/submissions/check-duplicate
Authorization: Bearer <token>
Content-Type: application/json

{
  "url": "https://example.com/article"
}
```

**Response (Duplicate Found):**
```json
{
  "success": true,
  "isDuplicate": true,
  "existingSubmission": {
    "id": "uuid",
    "title": "Existing Article Title",
    "status": "pending",
    "url": "https://example.com/article",
    "submitter": "username",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Response (No Duplicate):**
```json
{
  "success": true,
  "isDuplicate": false
}
```

#### Create Submission (with Duplicate Prevention)
```http
POST /api/submissions
Authorization: Bearer <token>
Content-Type: application/json

{
  "url": "https://example.com/article",
  "title": "Article Title",
  "publisher": "Publisher Name",
  "country": "GH",
  "category": "secondary"
}
```

**Response (409 if Duplicate):**
```json
{
  "success": false,
  "message": "This URL has already been submitted",
  "errorCode": "DUPLICATE_SUBMISSION",
  "existingSubmission": {
    "id": "uuid",
    "title": "Existing Article Title",
    "status": "pending",
    "url": "https://example.com/article",
    "submitter": "username",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Frontend Behavior

1. **User enters URL**: Form debounces for 800ms before checking
2. **Checking**: Shows "Checking for duplicates..." message
3. **Duplicate Found**: Shows yellow warning with:
   - Existing submission title
   - Current status
   - Submitter username
   - Link to view existing submission
4. **No Duplicate**: User can proceed with submission

## URL Normalization Examples

### These URLs are considered duplicates:
- `https://example.com/article` and `https://EXAMPLE.COM/article` (case-insensitive domain)
- `https://example.com/article` and `https://example.com/article/` (trailing slash)
- `https://example.com/article` and `https://example.com/article?utm_source=twitter` (tracking params)
- `https://example.com/article?b=2&a=1` and `https://example.com/article?a=1&b=2` (param order)

### These URLs are NOT considered duplicates:
- `https://example.com/Article` and `https://example.com/article` (case-sensitive paths)
- `https://example.com/article?page=1` and `https://example.com/article?page=2` (different params)
- `https://example.com/article1` and `https://example.com/article2` (different paths)

## Migration Notes

If deploying to an existing database with submissions:
1. The `normalizedUrl` field will be `null` for existing submissions
2. The `beforeValidate` hook will populate it when submissions are updated
3. Consider running a one-time migration script to populate existing records:

```javascript
// Migration script (not included, run manually if needed)
const submissions = await Submission.findAll({ where: { normalizedUrl: null } });
for (const submission of submissions) {
  try {
    submission.normalizedUrl = normalizeUrl(submission.url);
    await submission.save({ hooks: false, silent: true });
  } catch (error) {
    console.error(`Failed to normalize ${submission.id}:`, error);
  }
}
```

## Edge Cases Handled

1. **Rejected submissions**: Can be resubmitted with the same URL
2. **Invalid URLs**: Caught and return appropriate error messages
3. **Case sensitivity**: Domains are case-insensitive, paths are case-sensitive
4. **Tracking parameters**: Stripped before comparison
5. **Query parameter order**: Normalized by sorting alphabetically
6. **Trailing slashes**: Removed (except for root path)

## Performance Considerations

- Database index on `normalizedUrl` ensures fast lookups
- Frontend debouncing reduces unnecessary API calls
- Duplicate check happens asynchronously without blocking form interaction
