# Pull Request Submission Steps for T449390

## Pre-submission Checklist

- [x] All code changes committed
- [x] Build passes without errors
- [x] No TypeScript compilation errors
- [x] Testing guide created
- [x] Documentation written
- [ ] Manual testing completed (see TEST_DARK_THEME.md)
- [ ] Screenshots captured

## Step 1: Push Branch to Remote

```bash
# Make sure you're on the right branch
git branch
# Should show: * dark-theme-toggle

# Push to your fork
git push origin dark-theme-toggle

# If this is your first push of this branch:
git push -u origin dark-theme-toggle
```

## Step 2: Create Pull Request on GitHub

### Via GitHub CLI (if installed)
```bash
gh pr create --title "T449390: Add dark theme with system preference detection" --body-file PULL_REQUEST_BODY.md --base main
```

### Via GitHub Web Interface

1. Go to your fork: `https://github.com/<your-username>/SourceWiki`
2. Click "Compare & pull request" button (appears after pushing)
3. Set base repository: `Tiisu/SourceWiki` base: `main`
4. Set compare: `<your-username>/SourceWiki` compare: `dark-theme-toggle`
5. Title: `T449390: Add dark theme with system preference detection`
6. Description: Copy content from `PULL_REQUEST_BODY.md`
7. Add screenshots section with captured images
8. Link to task: Add `Closes T449390` or `Fixes T449390` in description
9. Click "Create pull request"

## Step 3: Add Screenshots to PR

### Screenshots to Capture

**Light Mode:**
1. Home page - full viewport showing navigation with theme toggle
2. Theme toggle dropdown - expanded to show options
3. Login page

**Dark Mode:**
4. Home page - same view as light mode
5. Theme toggle dropdown - showing "Dark" selected
6. Login page - demonstrating form visibility

**Evidence:**
7. Browser DevTools showing contrast ratio (use browser's color picker or contrast checker extension)
8. localStorage showing `theme` key

### How to Add Screenshots to PR
1. Take screenshots using your OS tool:
   - Windows: Win+Shift+S
   - Mac: Cmd+Shift+4
   - Linux: Varies by distro
2. Save as PNG files
3. Drag and drop into PR description in the Screenshots section
4. GitHub will automatically upload and embed them

## Step 4: Update PR Description

Add this section after uploading screenshots:

```markdown
## Screenshots

### Light Mode
![Home page - Light mode](screenshot-url-1)
![Theme toggle dropdown](screenshot-url-2)
![Login page - Light mode](screenshot-url-3)

### Dark Mode
![Home page - Dark mode](screenshot-url-4)
![Theme toggle showing Dark selected](screenshot-url-5)
![Login page - Dark mode](screenshot-url-6)

### WCAG Compliance
![Contrast checker showing 4.5:1+ ratio](screenshot-url-7)
```

## Step 5: Link to Task

In the PR description, ensure you have:
```markdown
Bug: T449390
```

This tells the system to link the PR to the task.

## Step 6: Request Review (if needed)

If the project has specific reviewers:
1. Click "Reviewers" in the right sidebar
2. Select appropriate reviewers
3. Click "Request review"

## Step 7: Monitor CI/CD

After creating the PR:
1. Check if any CI/CD checks run automatically
2. Wait for all checks to pass (green checkmarks)
3. Fix any issues if checks fail
4. Push fixes to the same branch (PR will update automatically)

## Common CI/CD Checks
- Build succeeds
- Tests pass (if any)
- Linting passes
- No merge conflicts

## Troubleshooting

### Push Rejected
If push is rejected due to merge conflicts:
```bash
git fetch origin
git rebase origin/main
# Resolve any conflicts
git push origin dark-theme-toggle --force-with-lease
```

### PR Shows Wrong Files
If you have uncommitted changes in other files:
```bash
git status
# Stash or commit any unwanted changes
git stash
# Then push again
git push origin dark-theme-toggle
```

### Cannot Push to Main Repository
Make sure you've forked the repository:
1. Go to https://github.com/Tiisu/SourceWiki
2. Click "Fork" button
3. Clone YOUR fork, not the main repository
4. Add upstream: `git remote add upstream https://github.com/Tiisu/SourceWiki`

## After PR is Created

1. Monitor for review comments
2. Address any requested changes
3. Push updates to the same branch (PR updates automatically)
4. Respond to review comments
5. Wait for approval and merge

## Example PR Description

Use this structure (from PULL_REQUEST_BODY.md):

```markdown
# T449390: Add Dark Theme with System Preference Detection

## Summary
[Brief description]

## Changes
[List of changes]

## Features
[Bullet list of features]

## Testing
[What you tested]

## Screenshots
[Add screenshots here]

Bug: T449390
```

## Quick Commands Summary

```bash
# 1. Check status
git status
git log --oneline -3

# 2. Push branch
git push -u origin dark-theme-toggle

# 3. Create PR via CLI (optional)
gh pr create --title "T449390: Add dark theme" --body-file PULL_REQUEST_BODY.md

# 4. After review, if changes needed
git add <files>
git commit -m "T449390: Address review feedback"
git push origin dark-theme-toggle
```

## Success!

Once your PR is merged:
1. Delete the feature branch locally: `git branch -d dark-theme-toggle`
2. Delete remote branch: `git push origin --delete dark-theme-toggle`
3. Update your main branch: `git checkout main && git pull upstream main`
4. Celebrate! 🎉

---

**Current Status**: Ready to push and create PR  
**Branch**: dark-theme-toggle  
**Task**: T449390  
**Commits**: 3  
**Files Changed**: 10 (7 modified, 3 created)
