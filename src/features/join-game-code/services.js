import { socket } from '../../App';

// normalize code
function normalizeCode(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 5);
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
