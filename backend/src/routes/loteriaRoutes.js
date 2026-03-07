import { Router } from 'express';

const loteriaRoutes = Router();

loteriaRoutes.post('/lobbies', (req, res) => {
  const { hostUserId, maxPlayers } = req.body || {};

  res.status(201).json({
    lobbyId: 'lot_400',
    hostUserId: hostUserId || 'u_9',
    status: 'waiting',
    maxPlayers: maxPlayers || 4,
    createdAt: new Date().toISOString(),
  });
});

loteriaRoutes.post('/lobbies/:lobbyId/join', (req, res) => {
  const { lobbyId } = req.params;

  res.status(200).json({
    lobbyId,
    playerCount: 2,
    status: 'waiting',
  });
});

loteriaRoutes.post('/lobbies/:lobbyId/start', (req, res) => {
  const { lobbyId } = req.params;

  res.status(200).json({
    gameId: 'game_55',
    lobbyId,
    status: 'active',
    startedAt: new Date().toISOString(),
  });
});

loteriaRoutes.post('/games/:gameId/call-card', (req, res) => {
  const { gameId } = req.params;
  const { userId, cardId, drawIndex } = req.body || {};

  res.status(200).json({
    gameId,
    calledBy: userId || 'u_9',
    cardId: cardId || 'card_17',
    drawIndex: typeof drawIndex === 'number' ? drawIndex : 0,
    accepted: true,
    updatedAt: new Date().toISOString(),
  });
});

loteriaRoutes.post('/games/:gameId/marks', (req, res) => {
  const { gameId } = req.params;

  res.status(200).json({
    gameId,
    accepted: true,
    updatedAt: new Date().toISOString(),
  });
});

loteriaRoutes.post('/games/:gameId/declare-win', (req, res) => {
  const { gameId } = req.params;
  const { userId } = req.body || {};

  res.status(200).json({
    gameId,
    winnerUserId: userId || 'u_10',
    status: 'completed',
    completedAt: new Date().toISOString(),
  });
});

export default loteriaRoutes;
