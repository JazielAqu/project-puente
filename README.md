# Puente

![Team Photo](assets/team_image.jpeg)
[*how?*](https://help.github.com/articles/about-readmes/#relative-links-and-image-paths-in-readme-files)

TODO: short project description, some sample screenshots or mockups
This project is a co-learning platform! We hope to build a platform where people can help each other learn languages using a structured and fun approach!

## Architecture

TODO:  descriptions of code organization and tools and libraries used
Code organization (planned):
- Frontend (`project-client`): React UI with multiple views and routing.
- Backend (`project-api`): REST API server and database access layer.
- Shared workflow: feature branches + pull requests for all changes.
- API: REST between client and server

Frontend components/views (planned):
- App (home)
- Pre-lobby view 
    - Input code / name
    - In lobby before game starts
    - host view with start button

- Roleplay Component
    - Role-selection
    - LineComponent
    - Nav buttons

- Loteria Component
    - Board Component
    - Deck Component
    - Click interactions
    - Call Loteria button (and validation)
    - Win/lose screen

Planned libraries/tools:
- React + Vite
- React Router
- Express (API server)
- PostgreSQL + Prisma (or Sequelize)
- Socket.IO for real-time co-learning lesson sessions
- Libre Translate (for translation)
- ESLint + Prettier

Real-time note:
- For two learners to interact in the same lesson, we will use WebSockets (Socket.IO) to sync shared lesson state live, while persisting lesson data/progress in the API database.

## Setup
TODO: how to get the project dev environment up and running, npm install etc
Initial setup (frontend repo):
1. `npm install`
2. `npm run dev`
3. Start backend: `npm run dev` (in API repo)

Planned full setup (once client/api scaffolding is committed):
1. Clone `project-client` and `project-api`.
2. Install dependencies in each repo.
3. Configure environment variables (`.env`) for API + database.
4. Run backend and frontend in separate terminals.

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
    - Link to mockups for project on Figma: [https://www.figma.com/design/11KKqoAOL9TjGhedlZg8Yb/Puente-Assignment--3?node-id=0-1&t=63ZWWGlSCp4hFxCW-1](https://www.figma.com/design/11KKqoAOL9TjGhedlZg8Yb/Puente-Assignment--3?node-id=0-1&t=63ZWWGlSCp4hFxCW-1)
