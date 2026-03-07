# API Contracts (Puente)

Last updated: February 28, 2026

This document defines the starter backend API contracts for parallel team development.
Reference implementation stubs live in `backend/src/routes/`.

## Goals
- Keep Co-learning and Loteria APIs independent.
- Freeze response shapes early so frontend and backend can build in parallel.
- Keep room for future auth and multiplayer scaling.

## Global Conventions
- Base URL (dev/prod): environment-specific.
- API prefix: `/api`
- Feature namespaces:
  - Co-learning: `/api/co-learning/...`
  - Loteria: `/api/loteria/...`
- Content type: `application/json`
- Time format: ISO-8601 (`2026-02-28T21:30:00Z`)
- IDs: string UUIDs

## Common Error Shape
All non-2xx responses should use:

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Lesson session not found.",
    "details": {}
  }
}
```

## Health Endpoint
Used for platform status checks:

- `GET /`
- 200 response:

```json
{
  "message": "welcome to (new) puente api!"
}
```

---

## Co-learning Contracts
Owner: Co-learning team

### 1) Create Lesson Session
- `POST /api/co-learning/sessions`
- Request:

```json
{
  "language": "es",
  "topic": "Introductions",
  "difficulty": "beginner"
}
```

- 201 response:

```json
{
  "sessionId": "cl_123",
  "language": "es",
  "topic": "Introductions",
  "difficulty": "beginner",
  "status": "waiting",
  "createdAt": "2026-02-28T21:30:00Z"
}
```

### 2) Get Lesson Session
- `GET /api/co-learning/sessions/:sessionId`
- 200 response:

```json
{
  "sessionId": "cl_123",
  "language": "es",
  "topic": "Introductions",
  "difficulty": "beginner",
  "status": "active",
  "participants": [
    {
      "userId": "u_1",
      "displayName": "Alex"
    },
    {
      "userId": "u_2",
      "displayName": "Gaelle"
    }
  ],
  "updatedAt": "2026-02-28T21:36:00Z"
}
```

### 3) Submit Lesson Turn
- `POST /api/co-learning/sessions/:sessionId/turns`
- Request:

```json
{
  "userId": "u_1",
  "inputText": "Hola, me llamo Alex.",
  "inputLanguage": "es"
}
```

- 201 response:

```json
{
  "turnId": "turn_88",
  "sessionId": "cl_123",
  "feedback": {
    "score": 0.92,
    "notes": [
      "Good sentence structure."
    ]
  },
  "createdAt": "2026-02-28T21:37:00Z"
}
```

### 4) Complete Lesson Session
- `POST /api/co-learning/sessions/:sessionId/complete`
- Request:

```json
{
  "completedBy": "u_1"
}
```

- 200 response:

```json
{
  "sessionId": "cl_123",
  "status": "completed",
  "completedAt": "2026-02-28T21:45:00Z"
}
```

### Co-learning Initial Data Entities
- `co_learning_sessions`
- `co_learning_participants`
- `co_learning_turns`
- `co_learning_feedback`

---

## Loteria Contracts
Owner: Loteria team

### 1) Create Match Lobby
- `POST /api/loteria/lobbies`
- Request:

```json
{
  "hostUserId": "u_9",
  "maxPlayers": 4
}
```

- 201 response:

```json
{
  "lobbyId": "lot_400",
  "hostUserId": "u_9",
  "status": "waiting",
  "maxPlayers": 4,
  "createdAt": "2026-02-28T21:30:00Z"
}
```

### 2) Join Lobby
- `POST /api/loteria/lobbies/:lobbyId/join`
- Request:

```json
{
  "userId": "u_10",
  "displayName": "Elizabeth"
}
```

- 200 response:

```json
{
  "lobbyId": "lot_400",
  "playerCount": 2,
  "status": "waiting"
}
```

### 3) Start Game
- `POST /api/loteria/lobbies/:lobbyId/start`
- Request:

```json
{
  "requestedBy": "u_9"
}
```

- 200 response:

```json
{
  "gameId": "game_55",
  "lobbyId": "lot_400",
  "status": "active",
  "startedAt": "2026-02-28T21:35:00Z"
}
```

### 4) Call Next Card
- `POST /api/loteria/games/:gameId/call-card`
- Request:

```json
{
  "userId": "u_9",
  "cardId": "card_17",
  "drawIndex": 5
}
```

- 200 response:

```json
{
  "gameId": "game_55",
  "calledBy": "u_9",
  "cardId": "card_17",
  "drawIndex": 5,
  "accepted": true,
  "updatedAt": "2026-02-28T21:37:00Z"
}
```

### 5) Mark Card Cell
- `POST /api/loteria/games/:gameId/marks`
- Request:

```json
{
  "userId": "u_10",
  "cardId": "card_17",
  "cellIndex": 12,
  "calledCard": "la_sirena"
}
```

- 200 response:

```json
{
  "gameId": "game_55",
  "accepted": true,
  "updatedAt": "2026-02-28T21:38:00Z"
}
```

### 6) Declare Win
- `POST /api/loteria/games/:gameId/declare-win`
- Request:

```json
{
  "userId": "u_10"
}
```

- 200 response:

```json
{
  "gameId": "game_55",
  "winnerUserId": "u_10",
  "status": "completed",
  "completedAt": "2026-02-28T21:40:00Z"
}
```

### Loteria Initial Data Entities
- `loteria_lobbies`
- `loteria_players`
- `loteria_games`
- `loteria_cards`
- `loteria_marks`

---

## Versioning and Change Rules
- Backward-compatible changes:
  - add optional fields
  - add new endpoints
- Breaking changes:
  - rename/remove fields
  - change required fields
  - change endpoint semantics
- For breaking changes, create `/api/v2/...` routes or add a migration plan in this file before implementation.

## Frontend Integration Notes
- Current frontend status check can use:
  - `VITE_API_URL=https://puenteapi.onrender.com`
  - `VITE_API_STATUS_PATH=/`
- Feature teams should call their own namespace services:
  - Loteria frontend -> `/api/loteria/...`
  - Co-learning frontend -> `/api/co-learning/...`
