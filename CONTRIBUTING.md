# Contributing to WikiSourceVerifier

Thank you for your interest in contributing to WikiSourceVerifier! This guide will help you get started with claiming tasks, setting up your development environment, and submitting your contributions.

## Table of Contents

- [Finding and Claiming Tasks](#finding-and-claiming-tasks)
- [Setting Up Your Development Environment](#setting-up-your-development-environment)
- [Making Changes](#making-changes)
- [Running Tests](#running-tests)
- [Submitting Your Contribution](#submitting-your-contribution)
- [Code Style Guidelines](#code-style-guidelines)
- [Getting Help](#getting-help)

## Finding and Claiming Tasks

### 1. Browse Available Tasks

Visit the **WikiSourceVerifier Phabricator board** to find open tasks:
- **Phabricator URL**: https://phabricator.wikimedia.org/tag/wikisourceverifier/
- Look for tasks tagged with `good-first-issue` or `help-wanted` if you're new to the project

### 2. Understand Task Labels

Tasks are categorized by:
- **Priority**: High, Medium, Low
- **Difficulty**: Easy, Intermediate, Advanced
- **Domain**: Frontend, Backend, Documentation, Testing, DevOps

### 3. Claim a Task

Before starting work:

1. **Comment on the task** in Phabricator to express your interest
2. **Wait for assignment** - A maintainer will assign the task to you
3. **Ask questions** if anything is unclear about the requirements

> ⚠️ **Important**: Do not start work until the task is assigned to you to avoid duplicate efforts.

## Setting Up Your Development Environment

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** v18 or newer
- **npm** v9 or newer
- **MariaDB** 10.6+ (or use SQLite for quick local testing)
- **Git**
- **Redis** (optional, for caching features)

### 1. Fork and Clone the Repository

```bash
# Fork the repository on GitHub first, then clone your fork
git clone https://github.com/YOUR-USERNAME/SourceWiki.git
cd SourceWiki

# Add the upstream repository
git remote add upstream https://github.com/Tiisu/SourceWiki.git
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env with your configuration
# For quick start with SQLite (no MariaDB required):
#   DB_DIALECT=sqlite
#   DB_STORAGE=./dev.sqlite

# Start the backend development server
npm run dev
```

The backend will run at `http://localhost:5000`.

### 3. Frontend Setup

Open a new terminal:

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Create environment file (optional)
cp .env.example .env

# Start the frontend development server
npm run dev
```

The frontend will run at `http://localhost:5173`.

### 4. Database Setup

#### Option A: MariaDB (Recommended for Production-like Environment)

```bash
# Create the database
mariadb -u root -e "CREATE DATABASE sourcewiki CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Tables are created automatically on backend startup
```

#### Option B: SQLite (Quick Local Testing)

```bash
# In backend directory
npm install sqlite3

# Update backend/.env
DB_DIALECT=sqlite
DB_STORAGE=./dev.sqlite
```

### 5. Verify Setup

1. Open `http://localhost:5173` in your browser
2. Try registering a new account
3. Submit a test reference
4. Verify the backend API responds at `http://localhost:5000/health`

## Making Changes

### 1. Create a Feature Branch

Always create a new branch for your work. Use the task ID in the branch name:

```bash
# Sync with upstream first
git fetch upstream
git checkout main
git merge upstream/main

# Create a new branch using the task ID
git checkout -b T123456-short-description

# Examples:
# git checkout -b T123456-add-search-filters
# git checkout -b T789012-fix-auth-redirect
# git checkout -b T345678-update-documentation
```

**Branch Naming Convention**:
- Format: `T[TASK-ID]-[short-description]`
- Use kebab-case for the description
- Keep it concise but descriptive

### 2. Make Your Changes

- Follow the existing code style
- Write clear, descriptive commit messages
- Keep commits focused and atomic
- Test your changes thoroughly

### 3. Commit Your Changes

Write meaningful commit messages that reference the task ID:

```bash
git add .
git commit -m "T123456: Add search filters to submission directory

- Implement filter by country, category, and status
- Add debounced search input
- Update API endpoint to support query parameters
- Add tests for filter functionality"
```

**Commit Message Format**:
```
T[TASK-ID]: Brief summary (50 chars or less)

- Detailed bullet points of what changed
- Why the change was necessary
- Any breaking changes or migration notes
```

## Running Tests

### Backend Tests

```bash
cd backend

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run only integration tests
npm run test:integration

# Run only unit tests
npm run test:unit
```

### Frontend Tests

```bash
cd frontend

# Build to check for TypeScript errors
npm run build

# Preview the production build
npm run preview
```

### Manual Testing Checklist

Before submitting your PR, test:

- [ ] User registration and login
- [ ] Submission creation and verification workflow
- [ ] Role-based access (contributor, verifier, admin)
- [ ] Mobile responsiveness
- [ ] Browser compatibility (Chrome, Firefox, Safari)

## Submitting Your Contribution

### 1. Push Your Branch

```bash
# Push to your fork
git push origin T123456-short-description
```

### 2. Create a Pull Request

1. Go to your fork on GitHub
2. Click "Compare & pull request"
3. Fill in the PR template:

```markdown
## Task Reference
Fixes: T123456

## Description
Brief description of what this PR does.

## Changes Made
- List of changes
- Another change
- And another

## Testing
- [ ] Backend tests pass
- [ ] Frontend builds without errors
- [ ] Manual testing completed
- [ ] No breaking changes

## Screenshots (if applicable)
Add screenshots for UI changes
```

4. Link the Phabricator task in the PR description
5. Request review from maintainers

### 3. Address Review Feedback

- Respond to all review comments
- Make requested changes in new commits
- Push updates to the same branch
- Re-request review when ready

### 4. After Merge

```bash
# Switch back to main
git checkout main

# Pull the latest changes
git pull upstream main

# Delete your feature branch
git branch -d T123456-short-description
git push origin --delete T123456-short-description
```

## Code Style Guidelines

### Backend (Node.js/Express)

- Use ES6+ features and ES modules (`import`/`export`)
- Follow existing patterns for controllers, routes, and middleware
- Use async/await for asynchronous operations
- Handle errors with try/catch and pass to error middleware
- Add JSDoc comments for complex functions
- Keep functions focused and under 50 lines when possible

**Example**:
```javascript
// @desc    Create new submission
// @route   POST /api/submissions
// @access  Private
export const createSubmission = async (req, res, next) => {
  try {
    const { url, title, publisher } = req.body;
    
    // Implementation
    
    res.status(201).json({ success: true, submission });
  } catch (error) {
    next(error);
  }
};
```

### Frontend (React/TypeScript)

- Use functional components with hooks
- Prefer TypeScript interfaces over types for object shapes
- Use meaningful component and variable names
- Keep components focused on a single responsibility
- Extract reusable logic into custom hooks
- Use Tailwind CSS for styling (avoid inline styles)

**Example**:
```typescript
interface SubmissionFormProps {
  onSubmit: (data: SubmissionData) => void;
  initialValues?: Partial<SubmissionData>;
}

export const SubmissionForm: React.FC<SubmissionFormProps> = ({ 
  onSubmit, 
  initialValues 
}) => {
  const [title, setTitle] = useState(initialValues?.title || '');
  
  // Implementation
  
  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
    </form>
  );
};
```

### Git Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

- `feat: T123456: Add new feature`
- `fix: T123456: Fix bug in authentication`
- `docs: T123456: Update API documentation`
- `style: T123456: Format code with prettier`
- `refactor: T123456: Restructure submission controller`
- `test: T123456: Add tests for user service`
- `chore: T123456: Update dependencies`

## Project Structure

```
SourceWiki/
├── backend/
│   ├── src/
│   │   ├── config/          # Database and app configuration
│   │   ├── controllers/     # Request handlers
│   │   ├── middleware/      # Auth, validation, error handling
│   │   ├── models/          # Database models
│   │   ├── routes/          # API route definitions
│   │   ├── services/        # Business logic (email, cache)
│   │   ├── utils/           # Helper functions
│   │   └── server.js        # Entry point
│   ├── tests/               # Test suite
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── lib/             # API client, utilities
│   │   ├── pages/           # Route-level components
│   │   ├── App.tsx          # Root component
│   │   └── main.tsx         # Entry point
│   └── package.json
├── README.md
└── CONTRIBUTING.md
```

## Common Tasks

### Adding a New API Endpoint

1. **Define the route** in `backend/src/routes/`
2. **Create the controller** in `backend/src/controllers/`
3. **Add validation** in `backend/src/middleware/validator.js`
4. **Update API documentation** in `backend/API_DOCUMENTATION.md`
5. **Write tests** in `backend/tests/integration/`

### Adding a New Page

1. **Create the component** in `frontend/src/pages/`
2. **Export from** `frontend/src/pages/index.ts`
3. **Add route** in `frontend/src/App.tsx`
4. **Update navigation** if needed

### Database Schema Changes

⚠️ **Important**: Sequelize `sync()` doesn't alter existing tables. For schema changes:

1. Document the required SQL `ALTER TABLE` statements
2. Test with a fresh database
3. Add migration notes to your PR description
4. Coordinate with maintainers for production deployment

## Getting Help

### Resources

- **Main Documentation**: See `README.md` in the repository root
- **API Documentation**: `backend/API_DOCUMENTATION.md`
- **Frontend Guide**: `frontend/README.md`
- **Backend Guide**: `backend/README.md`

### Communication Channels

- **Phabricator**: Comment on your assigned task for task-specific questions
- **GitHub Issues**: Report bugs or suggest features
- **Pull Requests**: Ask questions in PR comments during review

### Common Issues

#### Port Already in Use

```bash
# Find and kill the process
# Windows (PowerShell)
Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess | Stop-Process

# Linux/Mac
lsof -ti:5000 | xargs kill -9
```

#### Database Connection Issues

- Verify MariaDB is running
- Check credentials in `.env`
- Ensure database exists
- Try SQLite for quick testing

#### Frontend Build Errors

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run build
```

## Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Help newcomers learn and grow
- Focus on what is best for the community
- Show empathy towards other community members

## Recognition

Contributors will be acknowledged in:
- Repository contributors list
- Project documentation
- Release notes for significant contributions

Thank you for contributing to WikiSourceVerifier! 🎉
