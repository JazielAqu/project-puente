# Puente API Contracts

This document summarizes the current frontend-facing API contracts used by Puente. Persistent REST endpoints live in `project-api-puente`; realtime events live in `Puente-Socket-BACKEND`.

## Service Boundaries

- Frontend: `project-puente`
- REST API: `project-api-puente`
- Socket.IO backend: `Puente-Socket-BACKEND`

REST handles durable data. Socket.IO handles realtime lobby and session updates.

## Global REST Conventions

- Base URL: environment-specific, usually `VITE_API_URL` in the frontend.
- Content type: `application/json`
- Time format: ISO-8601 strings.
- Error shape:

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "A readable error message.",
    "details": {}
  }
}
```

## Health

```text
GET /health
GET /api/hello
```

## Co-Learning REST API

### List lessons

```text
GET /api/co-learning/lessons
```

Response:

```json
{
  "lessons": [
    {
      "id": 102,
      "lessonId": 102,
      "name": "Ordering Food",
      "title": "Ordering Food",
      "difficulty": "Beginner",
      "time": "10 min",
      "estimatedMinutes": 10,
      "topic": "Ordering Food"
    }
  ]
}
```

### Fetch a lesson script

```text
GET /api/co-learning/lessons/:lessonId/script
```

Response:

```json
{
  "lessonId": 102,
  "title": "Ordering Food",
  "description": "Practice simple restaurant ordering phrases.",
  "lines": [
    {
      "lineId": "...",
      "lineNumber": 1,
      "speaker": "Server",
      "text": "Hi, what would you like to order?",
      "translation": "Hola, que te gustaria pedir?",
      "pronunciationHint": null
    }
  ]
}
```

### Session endpoints

```text
POST /api/co-learning/sessions
GET  /api/co-learning/sessions/:sessionId
POST /api/co-learning/sessions/:sessionId/join
POST /api/co-learning/sessions/join
GET  /api/co-learning/sessions/:sessionId/script
```

Co-learning sessions are capped at two participants for the MVP.

## Loteria REST API

### Cards

```text
GET /api/loteria/cards
```

Returns active card catalog metadata used by the Loteria UI.

### Lobbies

```text
POST /api/loteria/lobbies
GET  /api/loteria/lobbies/:lobbyId
POST /api/loteria/lobbies/:lobbyId/join
POST /api/loteria/lobbies/:lobbyId/start
```

### Game state

```text
GET  /api/loteria/games/:gameId/calls
POST /api/loteria/games/:gameId/call-card
POST /api/loteria/games/:gameId/marks
POST /api/loteria/games/:gameId/declare-win
```

The backend treats card calls as canonical. The host submits card calls in draw order, and clients sync from the backend call list.

## Socket.IO Events

### Lobby flow

```text
reqCreate
create
reqJoin
roomUpdate
roomJoinError
exitRoom
startGame
```

### Co-learning flow

```text
setLesson
sessionUpdate
nextLine
finishLesson
endLesson
```

The socket backend broadcasts room and co-learning session updates to every connected client in the room.
