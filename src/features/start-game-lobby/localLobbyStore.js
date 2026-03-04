const STORAGE_KEY = 'puente:lobbies';

function safeParse(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
}

function readLobbies() {
  return safeParse(window.localStorage.getItem(STORAGE_KEY));
}

function writeLobbies(lobbies) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lobbies));
}

function normalizeCode(gameCode) {
  const code = String(gameCode || '').replace(/\D/g, '');
  return code.slice(0, 5);
}

export function saveLobby(lobby) {
  const lobbies = readLobbies();
  const next = {
    ...lobby,
    gameCode: normalizeCode(lobby.gameCode),
    updatedAt: new Date().toISOString(),
  };

  const index = lobbies.findIndex((item) => item.roomId === next.roomId);
  if (index >= 0) {
    lobbies[index] = { ...lobbies[index], ...next };
  } else {
    lobbies.push(next);
  }

  writeLobbies(lobbies);
  return next;
}

export function getLobbyByCode(gameCode) {
  const code = normalizeCode(gameCode);
  if (!code) return null;

  const lobbies = readLobbies();
  return lobbies.find((item) => normalizeCode(item.gameCode) === code) || null;
}

export function getLobbyByRoomId(roomId) {
  if (!roomId) return null;

  const lobbies = readLobbies();
  return lobbies.find((item) => item.roomId === roomId) || null;
}

export function addPlayerToLobby(gameCode, player) {
  const lobby = getLobbyByCode(gameCode);
  if (!lobby) return null;

  const playerName = String(player.displayName || '').trim();
  if (!playerName) return lobby;

  const normalizedName = playerName.toLowerCase();
  const hasPlayer = (lobby.players || []).some(
    (entry) => String(entry.displayName || '').trim().toLowerCase() === normalizedName,
  );

  if (hasPlayer) return lobby;

  const maxPlayers = Number(lobby.maxPlayers) || 0;
  if (maxPlayers > 0 && (lobby.players || []).length >= maxPlayers) {
    return { ...lobby, joinBlocked: 'full' };
  }

  const nextPlayers = [...(lobby.players || []), player];
  return saveLobby({ ...lobby, players: nextPlayers });
}

export function markLobbyStarted(roomId) {
  const lobby = getLobbyByRoomId(roomId);
  if (!lobby) return null;

  return saveLobby({
    ...lobby,
    status: 'active',
    startedAt: new Date().toISOString(),
  });
}
