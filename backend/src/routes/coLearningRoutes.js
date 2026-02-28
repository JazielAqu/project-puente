import { Router } from 'express';

const coLearningRoutes = Router();

coLearningRoutes.post('/sessions', (req, res) => {
  const { language, topic, difficulty } = req.body || {};

  res.status(201).json({
    sessionId: 'cl_123',
    language: language || 'es',
    topic: topic || 'Introductions',
    difficulty: difficulty || 'beginner',
    status: 'waiting',
    createdAt: new Date().toISOString(),
  });
});

coLearningRoutes.get('/sessions/:sessionId', (req, res) => {
  const { sessionId } = req.params;

  res.status(200).json({
    sessionId,
    language: 'es',
    topic: 'Introductions',
    difficulty: 'beginner',
    status: 'active',
    participants: [
      { userId: 'u_1', displayName: 'Alex' },
      { userId: 'u_2', displayName: 'Gaelle' },
    ],
    updatedAt: new Date().toISOString(),
  });
});

coLearningRoutes.post('/sessions/:sessionId/turns', (req, res) => {
  const { sessionId } = req.params;
  const { userId, inputText, inputLanguage } = req.body || {};

  res.status(201).json({
    turnId: 'turn_88',
    sessionId,
    userId: userId || 'u_1',
    inputText: inputText || '',
    inputLanguage: inputLanguage || 'es',
    feedback: {
      score: 0.92,
      notes: ['Good sentence structure.'],
    },
    createdAt: new Date().toISOString(),
  });
});

coLearningRoutes.post('/sessions/:sessionId/complete', (req, res) => {
  const { sessionId } = req.params;

  res.status(200).json({
    sessionId,
    status: 'completed',
    completedAt: new Date().toISOString(),
  });
});

export default coLearningRoutes;
