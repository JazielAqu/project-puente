# Puente API Scaffold

This is a minimal Express backend scaffold aligned with `../API_CONTRACTS.md`.

## Purpose
- Reserve endpoint structure for both teams.
- Return stable mock JSON while real logic is being implemented.
- Reduce route conflicts during parallel development.

## Run Locally
1. `cd backend`
2. `npm install`
3. `npm run dev`

Default port is `4000` (or `PORT` env var).

## Routes Included
- `GET /`
- Co-learning namespace: `/api/co-learning/...`
- Loteria namespace: `/api/loteria/...`

## Notes
- Current handlers are stubs and do not persist data.
- Unknown routes return the shared error format from `API_CONTRACTS.md`.
