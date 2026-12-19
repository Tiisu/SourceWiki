# T123456: Prevent duplicate URL submissions with normalization

## Summary
This PR implements comprehensive duplicate URL detection to prevent the same URL from being submitted multiple times. URLs are normalized before comparison to catch duplicates even when they differ in case, trailing slashes, or tracking parameters.

## Problem
The same URL can be submitted many times, which fills the verifiers' queue with duplicates and wastes time.

## Solution
- **Backend**: URL normalization utility + duplicate check on submission
- **Frontend**: Real-time duplicate warning before submission
- **Testing**: Comprehensive unit and integration tests

## Changes

### Backend

#### URL Normalization Utility (`backend/src/utils/urlNormalizer.js`)
- **New file** implementing URL normalization logic
- Lowercase domains (case-insensitive comparison)
- Remove trailing slashes from paths
- Strip tracking parameters (utm_*, fbclid, gclid, ref, etc.)
- Sort query parameters alphabetically for consistent comparison
- Preserve path case sensitivity (paths can be case-sensitive)

#### Database Schema (`backend/src/models/Submission.js`)
- Added `normalizedUrl` field (STRING, nullable, indexed)
- Added `beforeValidate` hook to auto-populate `normalizedUrl`
- Database index for fast duplicate lookups
- Import `normalizeUrl` utility

#### API Endpoints (`backend/src/controllers/submissionController.js`)
- **`createSubmission`**: Check for duplicates before creating
  - Returns 409 Conflict if URL already exists (pending or approved)
  - Provides existing submission details (id, title, status, url, submitter, createdAt)
  - Only blocks pending and approved submissions (rejected can be resubmitted)
- **`checkDuplicateUrl`** (NEW): POST `/api/submissions/check-duplicate`
  - Allows frontend to check for duplicates in real-time
  - Returns `isDuplicate: boolean` and existing submission details
  - Requires authentication

#### Routes (`backend/src/routes/submissionRoutes.js`)
- Added route for `checkDuplicateUrl` endpoint
- Import new controller function

#### Error Handling (`backend/src/utils/errorCodes.js`)
- Added `DUPLICATE_SUBMISSION` error code

### Frontend

#### Form Component (`frontend/src/components/SubmissionFormContent.tsx`)
- Added duplicate detection state management
- Debounced URL checking (800ms delay)
- Visual warning alert when duplicate detected:
  - Yellow warning box with alert icon
  - Existing submission title
  - Current status (pending/approved)
  - Submitter username
  - Link to view existing submission
- "Checking for duplicates..." loading state

#### API Client (`frontend/src/lib/api.ts`)
- Added `submissionApi.checkDuplicate(url)` method
- Sends POST request to check-duplicate endpoint

## Testing

### Unit Tests (`backend/tests/unit/urlNormalizer.test.js`)
**19 tests** covering URL normalizer edge cases:
- ✅ Lowercase host/domain
- ✅ Remove trailing slashes
- ✅ Preserve root path single slash
- ✅ Remove utm tracking parameters
- ✅ Remove fbclid and gclid
- ✅ Preserve non-tracking query parameters
- ✅ Sort query parameters alphabetically
- ✅ Preserve URL fragments
- ✅ Handle complex URLs
- ✅ Preserve path case sensitivity
- ✅ Error handling for invalid URLs
- ✅ URLs with ports and authentication
- ✅ Subdomain normalization
- ✅ `areUrlsEquivalent` utility tests

### Integration Tests (`backend/tests/integration/submissions.test.js`)
**8 new tests** for duplicate detection:
- ✅ Reject exact duplicate URLs
- ✅ Reject duplicates with different domain case
- ✅ Reject duplicates with trailing slashes
- ✅ Reject duplicates with tracking parameters
- ✅ Allow resubmission of rejected URLs
- ✅ Allow different query parameters
- ✅ Allow different paths
- ✅ Include existing submission details in error
- ✅ Check-duplicate endpoint tests (5 tests)

**All 70 submission tests pass** ✅

## URL Normalization Examples

### These URLs are considered duplicates:
```
https://example.com/article
https://EXAMPLE.COM/article        (case-insensitive domain)
https://example.com/article/       (trailing slash removed)
https://example.com/article?utm_source=twitter  (tracking stripped)
https://example.com/article?b=2&a=1             (params sorted)
```

### These URLs are NOT considered duplicates:
```
https://example.com/Article  ≠  https://example.com/article  (case-sensitive paths)
https://example.com/article?page=1  ≠  https://example.com/article?page=2  (different params)
https://example.com/article1  ≠  https://example.com/article2  (different paths)
```

## User Experience

### Before Submission
1. User enters URL in form
2. After 800ms, frontend checks for duplicates
3. If duplicate found:
   - Yellow warning box appears
   - Shows existing submission details
   - Provides link to existing submission
   - User can review before deciding to proceed

### On Submit
1. Backend performs duplicate check
2. If duplicate found:
   - Returns 409 Conflict
   - Frontend shows error message
   - Prevents wasted verification work

## Edge Cases Handled

1. **Rejected submissions**: Can be resubmitted with same URL ✅
2. **Invalid URLs**: Proper error handling ✅
3. **Case sensitivity**: Domains case-insensitive, paths case-sensitive ✅
4. **Tracking parameters**: Stripped before comparison ✅
5. **Query parameter order**: Normalized by sorting ✅
6. **Trailing slashes**: Removed (except root) ✅
7. **Existing submissions**: `normalizedUrl` will be null, populated on next update ✅

## Migration Notes

For existing databases:
- Existing submissions will have `normalizedUrl = null`
- The `beforeValidate` hook will populate it when submissions are updated
- No explicit migration script needed (happens automatically)
- Optional: Run one-time script to populate existing records (documented in DUPLICATE_URL_PREVENTION.md)

## Documentation

Created `DUPLICATE_URL_PREVENTION.md` with:
- Implementation details
- API usage examples
- URL normalization rules
- Edge cases
- Migration notes
- Performance considerations

## Performance Considerations

- Database index on `normalizedUrl` for O(1) lookups ✅
- Frontend debouncing reduces API calls ✅
- Duplicate check doesn't block form interaction ✅
- Efficient query with `Op.in` for status filtering ✅

## Security Considerations

- Requires authentication for duplicate check ✅
- No sensitive data exposed in duplicate warnings ✅
- Username displayed (already public information) ✅

## Related

- **Phabricator Task**: T123456
- **Purpose**: Prevent duplicate submissions in verifier queue
- **Impact**: Improves data quality and user experience
- **Follow CONTRIBUTING.md**: Branch naming, commit format ✅

## Testing Instructions

### Backend
```bash
cd backend
npm test -- urlNormalizer.test.js    # Unit tests (19 tests)
npm test -- submissions.test.js       # Integration tests (70 tests)
```

### Frontend
1. Start the backend and frontend servers
2. Register as a contributor
3. Submit a URL
4. Try to submit the same URL again (with or without tracking params)
5. Verify duplicate warning appears
6. Click link to view existing submission

### Manual Test Scenarios
1. Submit `https://example.com/article`
2. Try `https://EXAMPLE.COM/article` → Should warn
3. Try `https://example.com/article?utm_source=test` → Should warn
4. Try `https://example.com/different-article` → Should allow

## Checklist

- [x] Code follows project style and conventions
- [x] All tests pass (70/70 submission tests, 19/19 URL normalizer tests)
- [x] Documentation added (DUPLICATE_URL_PREVENTION.md)
- [x] Commit message follows format (T123456: ... Bug: T123456)
- [x] Branch named correctly (T123456-duplicate-url-prevention)
- [x] No merge conflicts with main
- [x] Error handling implemented
- [x] Edge cases covered
- [x] Database index added for performance

## Screenshots

_Add screenshots of the duplicate warning in the submission form here_

Bug: T123456
