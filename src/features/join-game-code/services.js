import { PUBLIC_API_URL } from '../../config/api';
import {
  addPlayerToLobby,
  getLobbyByCode,
  getLobbyByRoomId,
  saveLobby,
} from '../start-game-lobby/localLobbyStore';
import { socket } from '../../App';

function normalizeCode(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 5);
}

function normalizeGameType(rawType, roomId) {
  if (rawType === 'loteria' || rawType === 'co-learning') return rawType;
  if (String(roomId || '').startsWith('lot_')) return 'loteria';
  return 'co-learning';
}

function inferMaxPlayers(gameType, fallbackValue) {
  if (typeof fallbackValue === 'number' && fallbackValue > 0) return fallbackValue;
  return gameType === 'loteria' ? 8 : 2;
}

export async function joinLobbyWithCode({ gameCode, displayName }) {
  const normalizedCode = normalizeCode(gameCode);
  const normalizedName = String(displayName || '').trim();

  if (normalizedCode.length !== 5) {
    throw new Error('Please enter a valid 5-digit game code.');
  }

  if (!normalizedName) {
    throw new Error('Please enter your display name.');
  }

  try {
    const response = await fetch(`${PUBLIC_API_URL}/api/lobbies/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameCode: normalizedCode, displayName: normalizedName }),
    });

    if (response.ok) {
      const data = await response.json();
      const gameType = normalizeGameType(data.gameType, data.roomId);
      const roomId = data.roomId || data.sessionId || '';
      const roomCode = normalizeCode(data.roomCode || data.gameCode || normalizedCode);
      const maxPlayers = inferMaxPlayers(gameType, data.maxPlayers);

      const players = Array.isArray(data.players)
        ? data.players
        : Array.isArray(data.participants)
          ? data.participants.map((participant, index) => ({
              userId: participant.userId || `user_${index + 1}`,
              displayName: participant.displayName || `Player ${index + 1}`,
            }))
          : [];

      saveLobby({
        roomId,
        gameCode: roomCode,
        gameType,
        maxPlayers,
        players,
        status: data.status || 'waiting',
      });

      if (!socket.connected) {
        socket.connect();
      }
      socket.emit('reqJoin', [roomCode, normalizedName]);

      return {
        gameType,
        roomId,
        gameCode: roomCode,
        maxPlayers,
        joinedUserId: data.joinedUserId || data.userId || '',
      };
    }
  } catch (_error) {
    // Continue to fallback local-bridge path below.
  }

  const lobby = getLobbyByCode(normalizedCode);
  if (!lobby) {
    throw new Error('Game code not found. Please confirm with the host and try again.');
  }

  const player = {
    userId: `guest_${Date.now()}`,
    displayName: normalizedName,
  };

  const updatedLobby = addPlayerToLobby(normalizedCode, player);
  if (updatedLobby?.joinBlocked === 'full') {
    throw new Error('This lobby is full. Ask the host for another game code.');
  }

  const activeLobby = updatedLobby || lobby;

  if (!socket.connected) {
    socket.connect();
  }
  socket.emit('reqJoin', [normalizedCode, normalizedName]);

  return {
    gameType: activeLobby.gameType,
    roomId: activeLobby.roomId,
    gameCode: normalizedCode,
    maxPlayers: inferMaxPlayers(activeLobby.gameType, activeLobby.maxPlayers),
    joinedUserId: player.userId,
  };
}

export async function getJoinedLobbyState({ roomId, gameCode, gameType }) {
  const fromRoom = getLobbyByRoomId(roomId);
  if (fromRoom) {
    return {
      players: fromRoom.players || [],
      status: fromRoom.status || 'waiting',
      maxPlayers: inferMaxPlayers(gameType, fromRoom.maxPlayers),
    };
  }

  const fromCode = getLobbyByCode(gameCode);
  if (fromCode) {
    return {
      players: fromCode.players || [],
      status: fromCode.status || 'waiting',
      maxPlayers: inferMaxPlayers(gameType, fromCode.maxPlayers),
    };
  }

  throw new Error('Lobby not found.');
}
