# Project 4 Plan: Scaffolding

## Goal
Set up the initial project structure and team workflow so everyone can contribute through feature branches and pull requests.

## Scope
- In scope:
  - Decide and document the initial tech stack.
  - Create and verify starter structure for client and API repos.
  - Define PR and branching workflow for the team.
  - Ensure each team member opens at least one PR (documentation or code).
- Out of scope:
  - Full feature implementation.
  - Production hardening and optimization.

## Proposed Tech Stack
- Frontend (`project-client`):
  - React + Vite
  - React Router
  - CSS Modules or Tailwind CSS (team decision pending)
- Backend (`project-api`):
  - Node.js + Express
  - REST API endpoints
- Data:
  - PostgreSQL (via Neon/Supabase/Render Postgres)
  - Prisma ORM (preferred) or Sequelize
- Tooling:
  - ESLint + Prettier
  - GitHub Pull Requests for all changes

## Minimal Architecture Mapping
- API server backend:
  - Persist data to a database.
  - Model multiple data types (example: `users`, `lessons`, `flashcards`, `progress`).
- Frontend web app:
  - Read/write data through API.
  - Include multiple views (example: Home, Profile, Flashcards, Progress).
  - Include baseline styling.

## Scaffolding Deliverables
1. `project-client` runs and shows frontend hello world page.
2. `project-api` runs and exposes backend hello world route.
3. API has DB connection scaffold and initial model schema draft.
4. README includes architecture, setup, and deployment plan sections.
5. Team uses branch + PR workflow for every new task.

## Branch and PR Workflow
1. Create branch from `main`:
   - Example: `feature/scaffolding-client`, `feature/scaffolding-api`, `docs/readme-scaffolding`
2. Make focused changes.
3. Push branch and open PR with:
   - Summary of changes
   - Basic test/run notes
   - Any blockers or follow-ups
4. Merge only through PR (no direct pushes to `main`).

## Task Breakdown
1. Finalize stack choices for frontend, backend, DB, and styling.
2. Scaffold `project-client` and `project-api` hello worlds.
3. Add initial DB schema with at least two core models.
4. Update README setup steps and architecture diagram/text.
5. Ensure one PR from each team member.

## Risks and Mitigations
- Risk: Team diverges on stack choices.
  - Mitigation: Freeze choices in README before implementation.
- Risk: Inconsistent local setup.
  - Mitigation: Keep setup docs explicit and tested by each member.
- Risk: PR process not followed early.
  - Mitigation: Require PR links in team updates/check-ins.

## Definition of Done (This Milestone)
- Scaffolding runs locally for client and API.
- README has meaningful, current setup + architecture sections.
- At least one PR per team member exists in GitHub.
