import bedImg from '../../assets/graphics/loteria/bed.png';
import fridgeImg from '../../assets/graphics/loteria/fridge.png';
import keyImg from '../../assets/graphics/loteria/key.png';
import lampImg from '../../assets/graphics/loteria/lamp.png';
import markerImg from '../../assets/graphics/loteria/marker.png';
import mirrorImg from '../../assets/graphics/loteria/mirror.png';
import mugImg from '../../assets/graphics/loteria/mug.png';
import pencilImg from '../../assets/graphics/loteria/pencil.png';
import pillowImg from '../../assets/graphics/loteria/pillow.png';
import plateImg from '../../assets/graphics/loteria/plate.png';
import potImg from '../../assets/graphics/loteria/pot.png';
import soapImg from '../../assets/graphics/loteria/soap.png';
import tableImg from '../../assets/graphics/loteria/table.png';
import televisionImg from '../../assets/graphics/loteria/television.png';
import toiletImg from '../../assets/graphics/loteria/toilet.png';
import walletImg from '../../assets/graphics/loteria/wallet.png';
import { PUBLIC_API_URL } from '../../config/api';

const LOTERIA_STORE_KEY = 'puente:loteria-games';
const BOARD_SIZE = 4;
const LOTERIA_BACKEND_AUTH = import.meta.env.VITE_LOTERIA_BACKEND_AUTH === 'true';

const WIN_MASKS = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
  [0, 4, 8, 12],
  [1, 5, 9, 13],
  [2, 6, 10, 14],
  [3, 7, 11, 15],
];

const CARD_CATALOG = [
  { cardId: 'bed', name: 'Bed', imageSrc: bedImg },
  { cardId: 'fridge', name: 'Fridge', imageSrc: fridgeImg },
  { cardId: 'key', name: 'Key', imageSrc: keyImg },
  { cardId: 'lamp', name: 'Lamp', imageSrc: lampImg },
  { cardId: 'marker', name: 'Marker', imageSrc: markerImg },
  { cardId: 'mirror', name: 'Mirror', imageSrc: mirrorImg },
  { cardId: 'mug', name: 'Mug', imageSrc: mugImg },
  { cardId: 'pencil', name: 'Pencil', imageSrc: pencilImg },
  { cardId: 'pillow', name: 'Pillow', imageSrc: pillowImg },
  { cardId: 'plate', name: 'Plate', imageSrc: plateImg },
  { cardId: 'pot', name: 'Pot', imageSrc: potImg },
  { cardId: 'soap', name: 'Soap', imageSrc: soapImg },
  { cardId: 'table', name: 'Table', imageSrc: tableImg },
  { cardId: 'television', name: 'Television', imageSrc: televisionImg },
  { cardId: 'toilet', name: 'Toilet', imageSrc: toiletImg },
  { cardId: 'wallet', name: 'Wallet', imageSrc: walletImg },
];

const CARD_BY_ID = CARD_CATALOG.reduce((acc, card) => {
  acc[card.cardId] = card;
  return acc;
}, {});

function safeParse(raw) {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_error) {
    return {};
  }
}

function readGames() {
  return safeParse(window.localStorage.getItem(LOTERIA_STORE_KEY));
}

function writeGames(games) {
  window.localStorage.setItem(LOTERIA_STORE_KEY, JSON.stringify(games));
}

function shuffledCardIds() {
  const ids = CARD_CATALOG.map((card) => card.cardId);
  for (let index = ids.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = ids[index];
    ids[index] = ids[swapIndex];
    ids[swapIndex] = current;
  }
  return ids;
}

function createInitialGame({ roomId, userId }) {
  const playerId = userId || 'guest_local';
  const boardCardIds = shuffledCardIds();

  return {
    gameId: `game_${roomId || 'local'}`,
    roomId: roomId || 'loteria-local-room',
    status: 'active',
    boardSize: BOARD_SIZE,
    deckCardIds: shuffledCardIds(),
    calledCardIds: [],
    currentCardId: null,
    boardsByUser: {
      [playerId]: boardCardIds,
    },
    marksByUser: {
      [playerId]: [],
    },
    winnerUserId: null,
    updatedAt: new Date().toISOString(),
  };
}

function saveGame(roomId, game) {
  const games = readGames();
  const key = roomId || 'loteria-local-room';
  const next = {
    ...game,
    updatedAt: new Date().toISOString(),
  };

  writeGames({ ...games, [key]: next });
  return next;
}

function ensureUserBoard(game, userId) {
  const playerId = userId || 'guest_local';
  if (game.boardsByUser[playerId]) return game;

  return {
    ...game,
    boardsByUser: {
      ...game.boardsByUser,
      [playerId]: shuffledCardIds(),
    },
    marksByUser: {
      ...game.marksByUser,
      [playerId]: [],
    },
  };
}

function buildBoardCells(cardIds) {
  return cardIds.map((cardId, cellIndex) => {
    const rowIndex = Math.floor(cellIndex / BOARD_SIZE);
    const colIndex = cellIndex % BOARD_SIZE;
    const card = CARD_BY_ID[cardId];

    return {
      cellIndex,
      rowIndex,
      colIndex,
      cardId,
      name: card?.name || cardId,
      imageSrc: card?.imageSrc || '',
    };
  });
}

function hasWinningPattern(markedCellIndices) {
  const marksSet = new Set(markedCellIndices);
  return WIN_MASKS.some((mask) => mask.every((index) => marksSet.has(index)));
}

async function postJson(path, body) {
  const response = await fetch(`${PUBLIC_API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  return response.json();
}

export function getCardCatalog() {
  return CARD_CATALOG;
}

export function getOrCreateLoteriaGame({ roomId, userId }) {
  const key = roomId || 'loteria-local-room';
  const games = readGames();
  const current = games[key] || createInitialGame({ roomId: key, userId });
  const withBoard = ensureUserBoard(current, userId);
  return saveGame(key, withBoard);
}

export function getLoteriaView({ roomId, userId }) {
  const game = getOrCreateLoteriaGame({ roomId, userId });
  const playerId = userId || 'guest_local';
  const boardCardIds = game.boardsByUser[playerId] || [];
  const markedCellIndices = game.marksByUser[playerId] || [];

  return {
    ...game,
    boardCells: buildBoardCells(boardCardIds),
    markedCellIndices,
    canDeclareWin: hasWinningPattern(markedCellIndices),
    calledCards: game.calledCardIds.map((cardId) => ({
      cardId,
      name: CARD_BY_ID[cardId]?.name || cardId,
      imageSrc: CARD_BY_ID[cardId]?.imageSrc || '',
    })),
    currentCard: game.currentCardId
      ? {
        cardId: game.currentCardId,
        name: CARD_BY_ID[game.currentCardId]?.name || game.currentCardId,
        imageSrc: CARD_BY_ID[game.currentCardId]?.imageSrc || '',
      }
      : null,
  };
}

function buildNextDrawState(game) {
  if (game.status !== 'active') return game;

  const nextIndex = game.calledCardIds.length;
  const nextCardId = game.deckCardIds[nextIndex];

  if (!nextCardId) {
    return {
      ...game,
      status: 'completed',
      currentCardId: null,
    };
  }

  if (game.calledCardIds.includes(nextCardId)) {
    return game;
  }

  return {
    ...game,
    currentCardId: nextCardId,
    calledCardIds: [...game.calledCardIds, nextCardId],
  };
}

export async function drawNextLoteriaCard({ gameId, roomId, userId }) {
  const key = roomId || 'loteria-local-room';
  const game = getOrCreateLoteriaGame({ roomId: key });
  const nextGame = buildNextDrawState(game);
  const shouldSyncCall = Boolean(nextGame.currentCardId && nextGame.status === 'active');

  if (!shouldSyncCall) {
    return saveGame(key, nextGame);
  }

  const payload = {
    userId: userId || 'host_local',
    cardId: nextGame.currentCardId,
    drawIndex: nextGame.calledCardIds.length - 1,
  };

  if (LOTERIA_BACKEND_AUTH) {
    await postJson(`/api/loteria/games/${encodeURIComponent(gameId || game.gameId)}/call-card`, payload);
    return saveGame(key, nextGame);
  }

  // Local-first mode: keep scaffold responsive even if backend is still stubbed/offline.
  const savedGame = saveGame(key, nextGame);

  try {
    await postJson(`/api/loteria/games/${encodeURIComponent(gameId || game.gameId)}/call-card`, payload);
  } catch (_error) {
    // Intentionally ignored in local-first mode.
  }

  return savedGame;
}

export async function markLoteriaCell({ gameId, roomId, userId, cellIndex }) {
  const key = roomId || 'loteria-local-room';
  const playerId = userId || 'guest_local';
  const game = getOrCreateLoteriaGame({ roomId: key, userId: playerId });
  const boardCardIds = game.boardsByUser[playerId] || [];
  const cardId = boardCardIds[cellIndex];

  if (!cardId) {
    throw new Error('Cell does not exist.');
  }

  if (!game.calledCardIds.includes(cardId)) {
    throw new Error('This card has not been called yet.');
  }

  const previousMarks = game.marksByUser[playerId] || [];
  if (previousMarks.includes(cellIndex)) {
    return game;
  }

  const nextGame = saveGame(key, {
    ...game,
    marksByUser: {
      ...game.marksByUser,
      [playerId]: [...previousMarks, cellIndex],
    },
  });

  try {
    await postJson(`/api/loteria/games/${encodeURIComponent(gameId || game.gameId)}/marks`, {
      userId: playerId,
      cardId,
      cellIndex,
      calledCard: cardId,
    });
  } catch (_error) {
    // Keep local scaffold responsive even if backend is still stubbed/offline.
  }

  return nextGame;
}

export async function declareLoteriaWin({ gameId, roomId, userId }) {
  const key = roomId || 'loteria-local-room';
  const playerId = userId || 'guest_local';
  const game = getOrCreateLoteriaGame({ roomId: key, userId: playerId });
  const marks = game.marksByUser[playerId] || [];

  if (!hasWinningPattern(marks)) {
    throw new Error('Winning pattern not complete yet.');
  }

  const nextGame = saveGame(key, {
    ...game,
    status: 'completed',
    winnerUserId: playerId,
  });

  try {
    await postJson(`/api/loteria/games/${encodeURIComponent(gameId || game.gameId)}/declare-win`, {
      userId: playerId,
    });
  } catch (_error) {
    // Keep local scaffold responsive even if backend is still stubbed/offline.
  }

  return nextGame;
}
