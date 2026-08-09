# Contributing to DevSync

Thank you for your interest in contributing to DevSync! We welcome bug reports,
feature requests, and pull requests from everyone.

Please read our [Code of Conduct](CODE_OF_CONDUCT.md) before participating.

## Table of Contents

- [Development Setup](#development-setup)
- [Running Tests](#running-tests)
- [Code Style](#code-style)
- [Pull Request Guidelines](#pull-request-guidelines)

## Development Setup

### Prerequisites

- **Node.js** >= 18
- **npm** >= 9
- **PostgreSQL** >= 14

### Getting Started

1. **Clone the repository**

   ```bash
   git clone git@github.com:your-org/devsync.git
   cd devsync
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Copy the example environment file and fill in your values:

   ```bash
   cp .env.example .env.local
   ```

   At minimum you will need a `DATABASE_URL` pointing at your local PostgreSQL
   instance.

4. **Set up the database**

   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   npm run db:seed
   ```

5. **Start the development server**

   ```bash
   npm run dev
   ```

   The app will be available at <http://localhost:3000>.

## Running Tests

We use the built-in tooling for linting and type checking. There is no separate
unit test runner configured yet, but the following checks should pass before
submitting a change:

```bash
# Lint the codebase
npm run lint

# Type-check the project
npx tsc --noEmit

# Build the project to catch any bundling issues
npm run build
```

> **Note:** If you add a test framework later, document its commands here.

## Code Style

- This project uses **TypeScript** with strict mode enabled.
- We follow the **Prettier** formatting conventions (2-space indentation, single
  quotes, trailing commas, semicolons).
- ESLint is configured via `.eslintrc.json` and is enforced through
  `npm run lint`.
- Use **named exports** for modules and components.
- Keep components and utilities focused and small. Prefer composition over
  inheritance.
- Use the structured logger from `src/lib/logger.ts` instead of `console.log`.
- Use the domain error classes in `src/lib/errors.ts` for API error handling.

### Formatting

We recommend enabling format-on-save in your editor (see
`.vscode/settings.json`). Before committing, you can run:

```bash
npx prettier --write .
```

## Pull Request Guidelines

1. **Create a branch** from `main` with a descriptive name, e.g.
   `feat/add-velocity-chart` or `fix/rate-limit-error`.
2. **Keep changes focused.** A PR should address a single concern. If you find
   yourself fixing unrelated bugs, split them into separate PRs.
3. **Write a clear description** explaining the *what* and *why* of the change.
   Reference any related issues (e.g. `Closes #123`).
4. **Add or update tests** for any new functionality, and make sure existing
   tests still pass.
5. **Update documentation** (README, CHANGELOG, comments) as needed.
6. **Run the checks** locally before pushing:
   - `npm run lint`
   - `npx tsc --noEmit`
   - `npm run build`
7. **Keep the diff small and reviewable.** Rebase onto the latest `main` before
   opening the PR.
8. **Respond to review feedback** promptly and keep the conversation respectful.

Thank you for contributing!
