# Dark Theme Testing Guide

## Quick Test Steps

### 1. Visual Inspection
1. Start the dev server: `cd frontend && npm run dev`
2. Open http://localhost:3000 in your browser
3. Look for the sun/moon icon in the top-right navigation bar
4. Click it to open the theme dropdown
5. Test each option:
   - **Light**: Should show light background, dark text
   - **Dark**: Should show dark background, light text  
   - **System**: Should match your OS theme preference

### 2. Persistence Test
1. Select "Dark" mode
2. Refresh the page (F5)
3. Verify dark mode is still active
4. Check browser localStorage: `localStorage.getItem('theme')` should return `"dark"`

### 3. System Theme Test
1. Select "System" mode
2. Change your OS theme setting:
   - **Windows**: Settings → Personalization → Colors → Choose your mode
   - **macOS**: System Settings → Appearance → Light/Dark
   - **Linux**: Varies by desktop environment
3. Verify the app theme changes automatically

### 4. Page Coverage Test
Navigate through all pages and verify dark mode works:
- [x] Home page (/)
- [x] Login/Register (/auth)
- [ ] Directory (/directory)
- [ ] Submit (/submit) - requires login
- [ ] Profile (/profile) - requires login
- [ ] Admin (/admin) - requires admin/verifier role
- [ ] Country pages (/country/:code)

### 5. Component Test
Verify these UI elements work in dark mode:
- [x] Navigation bar
- [x] Country navigation
- [x] Footer
- [x] Cards
- [x] Buttons (all variants)
- [x] Form inputs
- [x] Dropdowns/Selects
- [x] Tables
- [ ] Badges
- [ ] Tooltips
- [ ] Modals/Dialogs
- [ ] Toast notifications

### 6. Contrast Test (WCAG AA)
Use a contrast checker tool:
- Light mode: Foreground `oklch(0.145 0 0)` on background `#ffffff`
- Dark mode: Foreground `oklch(0.985 0 0)` on background `oklch(0.145 0 0)`
- Muted text: `oklch(0.708 0 0)` on both backgrounds

Expected ratios:
- Light mode: >21:1 (excellent)
- Dark mode: >21:1 (excellent)  
- Muted in light: >7:1 (excellent)
- Muted in dark: >4.5:1 (passes AA)

### 7. Browser Test
Test in multiple browsers:
- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari
- [ ] Mobile browsers (responsive)

## Common Issues to Check

### Theme Not Switching
- Check browser console for errors
- Verify localStorage is not disabled
- Check if `.dark` class is applied to `<html>` element

### Colors Not Updating
- Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
- Check if CSS custom properties are supported
- Inspect element to verify CSS variables are defined

### System Theme Not Working
- Check browser support for `prefers-color-scheme` media query
- Verify OS theme setting is actually changing
- Check browser DevTools → Application → Local Storage

## Manual Accessibility Test

### Screen Reader Test
1. Use NVDA (Windows) or VoiceOver (Mac)
2. Navigate to theme toggle button
3. Verify it's announced as "Toggle theme" or similar
4. Verify dropdown options are readable
5. Verify theme change is announced

### Keyboard Navigation
1. Tab to theme toggle button
2. Press Enter/Space to open dropdown
3. Use arrow keys to navigate options
4. Press Enter to select
5. Verify focus is managed properly

## Automated Testing (Optional)

### Browser DevTools
```javascript
// Check theme in console
document.documentElement.classList.contains('dark')

// Check localStorage
localStorage.getItem('theme')

// Simulate OS preference
// Open DevTools → More tools → Rendering → Emulate CSS media feature prefers-color-scheme
```

### Theme Toggle Function Test
```javascript
// In browser console after app loads
const theme = localStorage.getItem('theme');
console.log('Current theme:', theme);

// Should be one of: 'light', 'dark', 'system'
// If 'system', check computed theme:
const isDark = document.documentElement.classList.contains('dark');
console.log('Dark mode active:', isDark);
```

## Expected Behavior

✅ **On first visit**: Theme should be 'system', matching OS preference  
✅ **After selection**: Theme should persist across page reloads  
✅ **System mode**: Should update automatically when OS theme changes  
✅ **All pages**: Should be readable in both light and dark modes  
✅ **Transitions**: Should be smooth, no flashing  
✅ **Accessibility**: Should work with keyboard and screen readers  

## Screenshot Checklist

For the PR, capture these screenshots:

### Light Mode
- [ ] Home page - full viewport
- [ ] Theme toggle - dropdown open
- [ ] Login page
- [ ] Directory page (if visible without login)

### Dark Mode
- [ ] Home page - full viewport
- [ ] Theme toggle - dropdown open showing "Dark" selected
- [ ] Login page  
- [ ] Directory page

### Evidence of WCAG Compliance
- [ ] Contrast checker screenshot showing 4.5:1+ ratio
- [ ] Browser DevTools showing computed colors

## Sign-off

After completing all tests:
- [ ] All visual tests pass
- [ ] Theme persistence works
- [ ] System theme detection works
- [ ] All pages are readable
- [ ] No console errors
- [ ] WCAG AA contrast verified
- [ ] Screenshots captured
- [ ] Ready for PR submission

**Tested by**: _________________  
**Date**: _________________  
**Browser(s)**: _________________  
**OS**: _________________  
