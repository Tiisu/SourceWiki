# Contributing to WikiSourceVerifier

Thank you for your interest in improving WikiSourceVerifier. This guide covers
the project workflow and the commands used to develop and check changes locally.

## Find a task

Browse the [SourceWiki tasks on Phabricator](https://phabricator.wikimedia.org/project/board/8391/)
and read a task's description and acceptance criteria before starting. If you
want to work on an unassigned task, leave a comment on it saying what you plan
to do and wait for the task author or a maintainer to confirm the scope. Ask
task-specific questions on the task itself.

## Set up the project

The project requires Node.js 24 (see the root `package.json`). Install
dependencies separately for the backend and frontend:

```sh
cd backend
npm ci
cd ../frontend
npm ci
```

Create the backend environment file from its example. On macOS or Linux:

```sh
cp backend/.env.example backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

The example uses MariaDB. For a local SQLite database instead, edit
`backend/.env` and set `DB_DIALECT=sqlite` and `DB_STORAGE=./dev.sqlite`.
The SQLite driver is included in the backend development dependencies. The
backend creates missing tables on startup. Keep real credentials and
environment files out of commits; `.env` files are ignored by Git.

The frontend's Vite configuration proxies `/api` requests to the backend on
port 5000. `VITE_API_URL` defaults to `http://localhost:3000/api` in
`frontend/.env.example`.

## Run the application

Start the backend and frontend in separate terminals from the repository root:

```sh
cd backend
npm run dev
```

```sh
cd frontend
npm run dev
```

Open <http://localhost:3000>. The backend listens on port 5000 by default.

## Run checks

Run backend tests from `backend/` (they use in-memory SQLite by default):

```sh
npm test
```

Build the frontend from `frontend/`:

```sh
npm run build
```

See [`backend/tests/README.md`](backend/tests/README.md) for test details,
including how to run the suite against a disposable MariaDB database.

## Send a change

1. Fork the [SourceWiki repository](https://github.com/Tiisu/SourceWiki) and
   clone your fork.
2. Create a branch named with the Phabricator task ID and a short description,
   for example `T123456-fix-api-error`.
3. Make a focused change and run the relevant checks above.
4. Commit with the task ID in the subject, for example
   `T123456: Fix API error response`.
5. Push the branch to your fork and open a GitHub pull request against
   `Tiisu/SourceWiki`'s `main` branch. Include the Phabricator task ID and link
   in the pull request description, and explain what you changed and which
   checks you ran.
6. Add the pull request link to the Phabricator task so the discussion and
   code review stay connected.

Please follow any additional instructions in the task or from the maintainers.
