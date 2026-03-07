import { socket } from '../../App';
import {
  addPlayerToLobby,
  getLobbyByCode,
} from '../start-game-lobby/localLobbyStore';

// normalize code
function normalizeCode(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 5);
}

function toLocalUserId(displayName) {
  const cleaned = String(displayName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return cleaned ? `local_${cleaned}` : `local_user_${Date.now()}`;
}

// trimmed down all of the local lobby creation bloat
// simply gets code / name, verifies them,
// then connect and reqJoin via socket
export function joinLobbyWithCode({ gameCode, displayName }) {
  const normalizedCode = normalizeCode(gameCode);
  const normalizedName = String(displayName || '').trim();

  if (normalizedCode.length !== 5) {
    throw new Error('Please enter a valid 5-digit game code.');
  }

  if (!normalizedName) {
    throw new Error('Please enter your display name.');
  }

  socket.connect();
  socket.emit('reqJoin', [normalizedCode, normalizedName]);
}

export function joinLobbyWithCodeLocal({ gameCode, displayName }) {
  const normalizedCode = normalizeCode(gameCode);
  const normalizedName = String(displayName || '').trim();

  if (normalizedCode.length !== 5) {
    throw new Error('Please enter a valid 5-digit game code.');
  }

  if (!normalizedName) {
    throw new Error('Please enter your display name.');
  }

  const existingLobby = getLobbyByCode(normalizedCode);
  if (!existingLobby) {
    throw new Error('Local lobby not found for that code.');
  }

  const joinedLobby = addPlayerToLobby(normalizedCode, {
    userId: toLocalUserId(normalizedName),
    displayName: normalizedName,
  });

  if (!joinedLobby) {
    throw new Error('Local lobby not found for that code.');
  }

  if (joinedLobby.joinBlocked === 'full') {
    throw new Error('Lobby is full.');
  }

  return {
    roomId: joinedLobby.roomId,
    gameCode: joinedLobby.gameCode,
    gameType: joinedLobby.gameType,
    joinedUserId: toLocalUserId(normalizedName),
    players: joinedLobby.players || [],
    maxPlayers: joinedLobby.maxPlayers,
    status: joinedLobby.status || 'waiting',
  };
}
