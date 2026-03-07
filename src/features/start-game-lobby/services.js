import { PUBLIC_API_URL } from '../../config/api';
import {
  getLobbyByRoomId,
  markLobbyStarted,
  saveLobby,
} from './localLobbyStore';

const HOST_PLAYER = {
  userId: 'host_local',
  displayName: 'You (Host)',
};

function toFiveDigitCode(value) {
  const raw = String(value || '').replace(/\D/g, '');
  if (raw.length >= 5) return raw.slice(-5);
  if (raw.length > 0) return raw.padStart(5, '0');
  return String(Math.floor(10000 + Math.random() * 90000));
}

function extractRoomId(payload, gameType) {
  if (gameType === 'loteria') {
    return payload?.lobbyId || `lot_${toFiveDigitCode()}`;
  }

  return payload?.sessionId || `cl_${toFiveDigitCode()}`;
}

function normalizePlayers(players) {
  if (!Array.isArray(players) || players.length === 0) {
    return [HOST_PLAYER];
  }

  return players.map((player, index) => ({
    userId: player.userId || player.id || `user_${index + 1}`,
    displayName: player.displayName || player.name || `Player ${index + 1}`,
  }));
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  return response.json();
}

export async function createLobby(gameType) {
  const maxPlayers = gameType === 'loteria' ? 8 : 2;
  const endpoint =
    gameType === 'loteria'
      ? `${PUBLIC_API_URL}/api/loteria/lobbies`
      : `${PUBLIC_API_URL}/api/co-learning/sessions`;

  const payload =
    gameType === 'loteria'
      ? { hostUserId: HOST_PLAYER.userId, maxPlayers }
      : { language: 'es', topic: 'Family Game Night', difficulty: 'beginner' };

  try {
    const data = await request(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const roomId = extractRoomId(data, gameType);

    return {
      ...saveLobby({
        roomId,
        gameCode: toFiveDigitCode(roomId),
        gameType,
        maxPlayers,
        players: [HOST_PLAYER],
        status: 'waiting',
      }),
      roomId,
      gameCode: toFiveDigitCode(roomId),
      players: [HOST_PLAYER],
      usingFallback: false,
    };
  } catch (_error) {
    const roomId = extractRoomId({}, gameType);
    return {
      ...saveLobby({
        roomId,
        gameCode: toFiveDigitCode(roomId),
        gameType,
        maxPlayers,
        players: [HOST_PLAYER],
        status: 'waiting',
      }),
      roomId,
      gameCode: toFiveDigitCode(roomId),
      players: [HOST_PLAYER],
      usingFallback: true,
    };
  }
}

export async function fetchLobbyState(gameType, roomId) {
  if (!roomId) {
    return { players: [HOST_PLAYER] };
  }

  const localLobby = getLobbyByRoomId(roomId);
  if (localLobby) {
    return {
      players: normalizePlayers(localLobby.players),
      status: localLobby.status || 'waiting',
    };
  }

  const endpoint =
    gameType === 'loteria'
      ? `${PUBLIC_API_URL}/api/loteria/lobbies/${roomId}`
      : `${PUBLIC_API_URL}/api/co-learning/sessions/${roomId}`;

  const data = await request(endpoint);

  const players =
    gameType === 'loteria'
      ? normalizePlayers(data.players)
      : normalizePlayers(data.participants);

  return { players };
}

export async function startLobbyGame(gameType, roomId) {
  if (!roomId) {
    throw new Error('Missing room id.');
  }

  if (gameType === 'loteria') {
    try {
      const result = await request(`${PUBLIC_API_URL}/api/loteria/lobbies/${roomId}/start`, {
        method: 'POST',
        body: JSON.stringify({ requestedBy: HOST_PLAYER.userId }),
      });
      markLobbyStarted(roomId);
      return {
        ...result,
        usingFallback: false,
      };
    } catch (_error) {
      markLobbyStarted(roomId);
      return {
        gameId: `game_${roomId}`,
        lobbyId: roomId,
        status: 'active',
        startedAt: new Date().toISOString(),
        usingFallback: true,
      };
    }
  }

  // Placeholder for future backend endpoint when co-learning lobby start is available.
  markLobbyStarted(roomId);
  return {
    sessionId: roomId,
    status: 'active',
    startedAt: new Date().toISOString(),
  };
}
