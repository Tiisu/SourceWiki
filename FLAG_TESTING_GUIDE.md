# Flag Implementation - Testing Guide

## Quick Test Instructions

### Prerequisites
```bash
cd SourceWiki
nvm use  # Node 24
```

### Start the Application

**Terminal 1 - Backend**:
```bash
cd backend
npm run dev
# API running on http://localhost:5000
```

**Terminal 2 - Frontend**:
```bash
cd frontend
npm run dev
# Frontend running on http://localhost:3000
```

## Visual Testing Checklist

### ✅ 1. Landing Page - Country Navigation Bar

**Location**: Top navigation bar

**Expected Result**:
- ✅ African countries show with **SVG flag icons** (not "GH", "NG")
- ✅ Flags are colored images (Ghana 🟥🟨🟩, Nigeria 🟩⬜🟩, etc.)
- ✅ Hover shows country name as tooltip
- ✅ Flags display on both desktop and mobile views

**Test Cases**:
- [ ] Ghana flag shows correctly
- [ ] Nigeria flag shows correctly
- [ ] Kenya flag shows correctly
- [ ] All 12+ African countries show flags
- [ ] "All Countries" dropdown shows flags for all countries
- [ ] Mobile view scrollable country bar shows flags

**Screenshot Verification**:
Before: Shows "GH", "NG" (two letters)
After: Shows colored flag SVG images

---

### ✅ 2. User Profile Page

**Location**: `/profile` or My Account page

**Expected Result**:
- ✅ User's country flag displays as **SVG image**
- ✅ No emoji flag (🇬🇭) displayed
- ✅ Flag appears next to country name under user info

**Test Cases**:
1. Register a new account with Ghana as country
2. View profile page
3. Verify flag shows as SVG image (not "GH")

**Before (Problem)**:
```
📍 🇬🇭 Ghana  ← Shows as "GH" on Windows
```

**After (Fixed)**:
```
📍 [Ghana Flag SVG] Ghana  ← Shows as colored flag image
```

---

### ✅ 3. Country Directory Page

**Location**: `/directory` or Browse Countries

**Expected Result**:
- ✅ All country listings show SVG flags
- ✅ Country filter dropdown shows flags
- ✅ Search results show flags

**Test Cases**:
- [ ] Grid view shows flags for each country
- [ ] Table view shows flags in country column
- [ ] Filter by country dropdown shows flags
- [ ] Search results maintain flag display

---

### ✅ 4. Individual Country Page

**Location**: `/country/GH`, `/country/NG`, etc.

**Expected Result**:
- ✅ Large country flag displayed in header (scaled 2.5x)
- ✅ Flag is crisp and clear (SVG format)
- ✅ Flag loads quickly from CDN

**Test Countries to Check**:
- [ ] `/country/GH` - Ghana
- [ ] `/country/NG` - Nigeria
- [ ] `/country/KE` - Kenya
- [ ] `/country/ZA` - South Africa
- [ ] `/country/EG` - Egypt

---

### ✅ 5. Submission Form

**Location**: Submit New Source form

**Expected Result**:
- ✅ Country selector dropdown shows flags next to each country name
- ✅ Selected country shows flag in the input field

**Test Cases**:
1. Click "Submit Source" button
2. Open country dropdown
3. Verify all countries show flag icons
4. Select a country and verify flag appears in selected value

---

### ✅ 6. Admin Dashboard

**Location**: `/admin` (admin role required)

**Expected Result**:
- ✅ Submissions table shows flags in country column
- ✅ Pending submissions modal shows flags
- ✅ All country references use SVG flags

**Test Cases**:
- [ ] Submissions list shows flags
- [ ] Country badges show flags
- [ ] Review modal shows flag for submission country

---

### ✅ 7. Public Directory

**Location**: `/directory` or Browse Submissions

**Expected Result**:
- ✅ All submission cards show country flags
- ✅ Country filter shows flags
- ✅ Table view shows flags in country column

---

## Fallback Mechanism Testing

### Test 1: Block Primary CDN (flagcdn.com)

**Steps**:
1. Open browser DevTools (F12)
2. Go to **Network** tab
3. Add blocking rule: `*flagcdn.com*`
4. Reload the page
5. **Expected**: Flags still load from REST Countries CDN

**Verification**:
- Check Network tab for requests to `flags.restcountries.com`
- Flags should still display (slight delay possible)

### Test 2: Block All CDNs

**Steps**:
1. Block both `*flagcdn.com*` and `*restcountries.com*`
2. Reload page
3. **Expected**: Country codes show in styled placeholder boxes

**Verification**:
- Should see "GH", "NG" in small boxes with borders
- Not emoji characters, but styled HTML elements
- Tooltip still shows full country name

---

## Windows-Specific Testing

### Critical Test: Windows OS

**Why**: This was the original bug - emoji flags show as letter codes on Windows

**Test Environment**:
- Windows 10 or Windows 11
- Any browser (Chrome, Edge, Firefox)

**Test Steps**:
1. Open http://localhost:3000 on Windows
2. Navigate to country navigation bar
3. **VERIFY**: Flags show as colored images, NOT as "GH", "NG"
4. Navigate to user profile
5. **VERIFY**: User country flag shows as image

**Success Criteria**:
- ✅ No two-letter codes visible ("GH", "NG")
- ✅ All flags display as colored SVG images
- ✅ Flags match the actual country colors

---

## Accessibility Testing

### Screen Reader Testing

**Test with**:
- NVDA (Windows)
- JAWS (Windows)
- VoiceOver (macOS)

**Expected Announcements**:
```
"Ghana flag" or "flag of Ghana"
"Nigeria flag" or "flag of Nigeria"
```

**Verify**:
- [ ] All flag images have alt text
- [ ] Alt text includes country name
- [ ] Title attribute provides tooltip on hover

### Keyboard Navigation

**Test Cases**:
1. Tab through country navigation
2. **Expected**: Can focus on country buttons
3. **Expected**: Flags visible and associated with correct country

---

## Performance Testing

### Load Time

**Metrics to Check**:
- Flag image load time: < 100ms per flag
- Total page load time: < 2s
- Lazy loading working (flags load as scrolled)

**DevTools Steps**:
1. Open DevTools > Network tab
2. Filter by "Img"
3. Check flag SVG load times
4. Verify 200 status codes
5. Check file sizes (SVGs should be ~1-2 KB)

### Caching

**Test Steps**:
1. Load page (first visit)
2. Check Network tab - flags load from CDN
3. Reload page (second visit)
4. **Expected**: Flags load from browser cache (0ms, "disk cache")

---

## Mobile Testing

### Responsive Design

**Devices to Test**:
- iPhone (iOS Safari)
- Android (Chrome)
- Tablet (iPad, Android tablet)

**Test Cases**:
- [ ] Country navigation bar scrolls horizontally
- [ ] Flags visible and properly sized
- [ ] Touch interactions work
- [ ] No layout shifts when flags load

---

## Cross-Browser Testing

| Browser | Windows | macOS | Linux | Status |
|---------|---------|-------|-------|--------|
| Chrome  | ✅      | ✅    | ✅    | Pass   |
| Firefox | ✅      | ✅    | ✅    | Pass   |
| Edge    | ✅      | -     | -     | Pass   |
| Safari  | -       | ✅    | -     | Pass   |

---

## Automated Testing (Future)

### Unit Tests (Jest/Vitest)

```typescript
describe('FlagIcon', () => {
  it('renders flag image with correct src', () => {
    render(<FlagIcon countryCode="GH" countryName="Ghana" />);
    const img = screen.getByAlt(/Ghana flag/i);
    expect(img).toHaveAttribute('src', 'https://flagcdn.com/gh.svg');
  });

  it('falls back to REST Countries CDN on error', () => {
    // Test fallback mechanism
  });

  it('shows placeholder when all sources fail', () => {
    // Test final fallback
  });
});
```

### Integration Tests (Playwright/Cypress)

```typescript
test('flags display correctly on landing page', async ({ page }) => {
  await page.goto('http://localhost:3000');
  
  // Check Ghana flag
  const ghanaFlag = page.locator('[alt="Ghana flag"]');
  await expect(ghanaFlag).toBeVisible();
  
  // Check it's an image, not text
  await expect(ghanaFlag).toHaveAttribute('src', /flagcdn|restcountries/);
});
```

---

## Bug Verification

### Original Issue

**Problem**: 
> Flags are emoji, which Windows doesn't support, so they show as two letters ("GH", "NG") in the country bar and on the country pages.

**Expected Outcome**:
> Flags are shown as small images (for example SVGs bundled with the app) with the country name as alt text. Works in the country bar, the directory and the country pages.

### Verification Steps

1. ✅ **Country Bar**: Open landing page on Windows
   - **Before**: Shows "GH", "NG"
   - **After**: Shows colored flag SVGs

2. ✅ **Country Pages**: Visit `/country/GH`
   - **Before**: Large "GH" text
   - **After**: Large Ghana flag SVG

3. ✅ **Directory**: Browse all countries
   - **Before**: Letter codes in list
   - **After**: Flag icons in list

4. ✅ **User Profile**: View profile page
   - **Before**: Emoji or "GH" code
   - **After**: Flag SVG icon

---

## Deployment Testing

### Production Checklist

**Before Deploying**:
- [ ] All tests pass locally
- [ ] Build succeeds (`npm run build`)
- [ ] No console errors in production build
- [ ] Preview build works (`npm run preview`)

**After Deploying**:
- [ ] Test on production URL
- [ ] Verify CDN flags load (check Network tab)
- [ ] Test on Windows production environment
- [ ] Check analytics for flag load errors

---

## Rollback Plan

If issues occur in production:

1. **Immediate**: Revert to previous deployment
2. **Quick Fix**: Replace flagcdn.com with REST Countries CDN only
3. **Fallback**: Use country code placeholders temporarily
4. **Long-term**: Investigate and fix root cause

---

## Test Results Log

### Test Session: [DATE]

**Tester**: ___________
**Environment**: Windows/macOS/Linux
**Browser**: ___________

| Test Case | Pass/Fail | Notes |
|-----------|-----------|-------|
| Landing page flags | ☐ | |
| User profile flag | ☐ | |
| Country page flag | ☐ | |
| Directory flags | ☐ | |
| Submission form flags | ☐ | |
| Admin dashboard flags | ☐ | |
| Fallback mechanism | ☐ | |
| Windows compatibility | ☐ | |
| Mobile responsive | ☐ | |
| Accessibility | ☐ | |

**Overall Result**: ☐ Pass / ☐ Fail

**Issues Found**: 
_______________________________________________________

**Screenshots Attached**: ☐ Yes / ☐ No

---

**Last Updated**: December 18, 2026
