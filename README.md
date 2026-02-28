# Puente

![Team Photo](Insert a Team Photo URL here)
[*how?*](https://help.github.com/articles/about-readmes/#relative-links-and-image-paths-in-readme-files)

TODO: short project description, some sample screenshots or mockups
Puente is currently scoped to two core experiences:
- Co-learning language lessons
- Loteria multiplayer game

This repo contains a frontend scaffold that lets both feature teams build independently.
API contracts for parallel backend/frontend work live in `API_CONTRACTS.md`.

## Architecture

TODO:  descriptions of code organization and tools and libraries used
Code organization (current scaffold):
- `src/App.jsx`: lightweight route shell (`/`, `/co-learning`, `/loteria`)
- `src/config/api.js`: API URL config + hello-check call
- `src/features/home/`: home screen module
- `src/features/loteria/`: loteria page + feature service stubs
- `src/features/co-learning/`: co-learning page + feature service stubs
- `src/styles.css`: shared styles for home cards and placeholder pages
- `backend/`: Express API route scaffold for both feature domains

Libraries/tools:
- React + Vite

## Setup
TODO: how to get the project dev environment up and running, npm install etc
Initial setup:
1. `npm install`
2. Copy `.env.example` to `.env.local` and set API URLs.
3. `npm run dev`

Environment variables:
- `VITE_API_URL`: primary URL used by browser requests.
- `VITE_API_STATUS_PATH`: optional route used for API status check (default: `/api/hello`).
- `VITE_RENDER_PUBLIC_URL`: optional fallback to your public Render URL.
- `VITE_RENDER_INTERNAL_URL`: optional internal Render URL (for reference/server-side use only, not browser requests).

## Deployment
TODO: how to deploy the project
Planned deployment:
- Frontend: Render static site (or Vercel).
- Backend API: Render web service.
- Database: Render Postgres (or Supabase/Neon).

## Team Workflow
- Every new feature/change starts with a plan in `plan/`.
- Work happens in feature branches (no direct pushes to `main`).
- Every feature/change is merged through a pull request.

## Authors
- Alex Cruz-Valencia
- Gaelle Valmir
- Elizabeth Dalton
- Jaziel Aquino

## Acknowledgments
- Magic Patterns was used for UX/UI Mockups
- Figma make was used for Figma mockups
