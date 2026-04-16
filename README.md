# Puente

![Team Photo](assets/team_image.jpeg)

Puente is a multiplayer language-learning web app built around two shared experiences:

- Co-learning lessons where two players take turns practicing scripted dialogue.
- Loteria gameplay where players join a shared room, receive individual boards, and follow synchronized card calls.

This repository contains the React frontend for Puente. The app talks to a separate REST API for persistent data and a Socket.IO service for realtime lobby and game updates.

## Architecture

Puente is split across three deployable services:

- `project-puente`: React + Vite frontend for home, lobby, co-learning, and Loteria screens.
- `project-api-puente`: Express + Prisma + PostgreSQL API for persistent co-learning scripts, sessions, Loteria card catalog data, lobbies, games, deck calls, and board records.
- `Puente-Socket-BACKEND`: Socket.IO realtime service for multiplayer room events, lobby updates, and co-learning session synchronization.

The frontend uses REST calls for durable state and Socket.IO events for realtime state:

- REST API: lesson lists, scripts, Loteria card catalog, lobby start flow, card-call persistence, and win/mark compatibility endpoints.
- Socket.IO: room creation, joining, player updates, game start broadcasts, and co-learning turn/session updates.
- Local UI state: Zustand store, route state, and local fallback data for development resilience.

## Tech Stack

- React 18
- Vite
- Socket.IO client
- Zustand with Immer middleware
- Font Awesome icons
- CSS
- Render deployment targets for frontend, REST API, socket backend, and PostgreSQL

## Features

- Game selection home screen for Co-learning and Loteria.
- Shared room-code lobby flow for hosts and joining players.
- Co-learning lesson picker backed by API script metadata.
- Turn-based co-learning practice with shared Socket.IO session state.
- Loteria board UI with per-player randomized board layouts.
- Backend-backed Loteria card calls so all players stay in sync.
- Start countdown before Loteria card draw begins.
- Render/local environment configuration through Vite environment variables.

## Local Setup

Install dependencies:

```bash
npm install
```

Create a local `.env` from `.env.example`:

```bash
cp .env.example .env
```

Typical local values:

```bash
VITE_API_URL=http://localhost:4000
VITE_API_STATUS_PATH=/api/hello
VITE_LOTERIA_BACKEND_AUTH=true
VITE_AUTO_LOCAL_JOIN_FALLBACK=false
```

Run the frontend:

```bash
npm run dev
```

The frontend expects the API service and socket service to be running separately.

## Related Services

Run the REST API:

```bash
cd ../project-api-puente
npm install
npm run dev
```

Run the socket backend:

```bash
cd ../Puente-Socket-BACKEND
npm install
npm run dev
```

## Useful Scripts

```bash
npm run dev
npm run build
npm run preview
```

## Deployment

The deployed app uses:

- Frontend static site on Render.
- REST API web service on Render.
- Socket.IO web service on Render.
- PostgreSQL database on Render.

Production environment values should point `VITE_API_URL` at the deployed API and the socket client at the deployed Socket.IO service.

## Project Notes

Co-learning does not use browser speech recognition. The current learning loop is a turn-based dialogue practice flow where each player reads the assigned line and advances the shared session.

Loteria uses the backend as the source of truth for card draw order to keep host and joiner clients synchronized.

## Authors

- Alex Cruz-Valencia
- Gaelle Valmir
- Elizabeth Dalton
- Jaziel Aquino

## Acknowledgments

- Magic Patterns was used for UX/UI mockups.
- Figma Make was used for Figma mockups.
- Figma mockups: [Puente Assignment 3](https://www.figma.com/design/11KKqoAOL9TjGhedlZg8Yb/Puente-Assignment--3?node-id=0-1&t=63ZWWGlSCp4hFxCW-1)
