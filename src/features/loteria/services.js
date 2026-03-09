import { PUBLIC_API_URL } from '../../config/api';

const LOTERIA_STORE_KEY = 'puente:loteria-games';
const BOARD_SIZE = 4;
const BOARD_CELL_COUNT = BOARD_SIZE * BOARD_SIZE;
const LOTERIA_BACKEND_AUTH = import.meta.env.VITE_LOTERIA_BACKEND_AUTH === 'true';
const AUTO_DRAW_INTERVAL_MS = 4000;
const HOST_USER_ID = 'host_local';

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

const loteriaImageModules = import.meta.glob('../../assets/graphics/loteria/*.png', {
  eager: true,
  import: 'default',
});

function toTitleCase(value) {
  return value
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const CARD_CATALOG = Object.entries(loteriaImageModules)
  .map(([path, imageSrc]) => {
    const filename = path.split('/').pop() || '';
    const cardId = filename.replace(/\.png$/i, '');
    return {
      cardId,
      name: toTitleCase(cardId),
      imageSrc,
    };
  })
  .sort((first, second) => first.name.localeCompare(second.name));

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

function boardCardIdsFromDeck(deckCardIds) {
  return deckCardIds.slice(0, BOARD_CELL_COUNT);
}

function createInitialGame({ roomId, userId }) {
  const playerId = userId || 'guest_local';
  const deckCardIds = shuffledCardIds();
  const boardCardIds = boardCardIdsFromDeck(deckCardIds);

  return {
    gameId: `game_${roomId || 'local'}`,
    roomId: roomId || 'loteria-local-room',
    status: 'active',
    boardSize: BOARD_SIZE,
    deckCardIds,
    calledCardIds: [],
    currentCardId: null,
    autoDrawPaused: false,
    autoDrawIntervalMs: AUTO_DRAW_INTERVAL_MS,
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
  const boardCardIds = boardCardIdsFromDeck(game.deckCardIds || shuffledCardIds());

  return {
    ...game,
    boardsByUser: {
      ...game.boardsByUser,
      [playerId]: boardCardIds,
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
    const error = new Error(`Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

async function getJson(path) {
  const response = await fetch(`${PUBLIC_API_URL}${path}`);
  if (!response.ok) {
    const error = new Error(`Request failed (${response.status})`);
    error.status = response.status;
    throw error;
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
    autoDrawPaused: Boolean(game.autoDrawPaused),
    autoDrawIntervalMs: Number(game.autoDrawIntervalMs) || AUTO_DRAW_INTERVAL_MS,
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
  if (game.status !== 'active' || game.autoDrawPaused) return game;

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
  const callerUserId = userId || HOST_USER_ID;
  const game = getOrCreateLoteriaGame({ roomId: key, userId: callerUserId });
  const resolvedGameId = gameId || game.gameId;

  // Frontend safety: never let non-host clients issue call-card writes.
  if (callerUserId !== HOST_USER_ID) {
    return syncLoteriaCalledCards({
      gameId: resolvedGameId,
      roomId: key,
      userId: callerUserId,
    });
  }

  const nextGame = buildNextDrawState(game);
  const shouldSyncCall = Boolean(nextGame.currentCardId && nextGame.status === 'active');

  if (!shouldSyncCall) {
    return saveGame(key, nextGame);
  }

  const payload = {
    userId: callerUserId,
    cardId: nextGame.currentCardId,
    drawIndex: nextGame.calledCardIds.length - 1,
  };

  const callCardPath = `/api/loteria/games/${encodeURIComponent(resolvedGameId)}/call-card`;

  try {
    await postJson(callCardPath, payload);
  } catch (error) {
    // If server rejects stale/non-host calls, immediately sync canonical state.
    if (error?.status === 403 || error?.status === 409) {
      return syncLoteriaCalledCards({
        gameId: resolvedGameId,
        roomId: key,
        userId: callerUserId,
      });
    }
    if (LOTERIA_BACKEND_AUTH) {
      throw error;
    }
    // Local-first mode fallback.
    return saveGame(key, nextGame);
  }

  // Keep local state canonical to backend order after each successful write.
  try {
    return await syncLoteriaCalledCards({
      gameId: resolvedGameId,
      roomId: key,
      userId: callerUserId,
    });
  } catch (error) {
    if (LOTERIA_BACKEND_AUTH) {
      throw error;
    }
    return saveGame(key, nextGame);
  }
}

export async function syncLoteriaCalledCards({ gameId, roomId, userId }) {
  const key = roomId || 'loteria-local-room';
  const game = getOrCreateLoteriaGame({ roomId: key, userId });

  const payload = await getJson(`/api/loteria/games/${encodeURIComponent(gameId || game.gameId)}/calls`);
  const calledCardIds = Array.isArray(payload.calledCards)
    ? payload.calledCards
      .map((entry) => entry.cardId)
      .filter((cardId) => typeof cardId === 'string' && cardId.length > 0)
    : [];

  const nextGame = {
    ...game,
    status: typeof payload.status === 'string' ? payload.status : game.status,
    calledCardIds,
    currentCardId: payload.currentCardId || calledCardIds[calledCardIds.length - 1] || null,
  };

  return saveGame(key, nextGame);
}

export function toggleLoteriaAutoDraw({ roomId, paused }) {
  const key = roomId || 'loteria-local-room';
  const game = getOrCreateLoteriaGame({ roomId: key });

  return saveGame(key, {
    ...game,
    autoDrawPaused: typeof paused === 'boolean' ? paused : !game.autoDrawPaused,
  });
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
