import cors from 'cors';
import express from 'express';
import coLearningRoutes from './routes/coLearningRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import loteriaRoutes from './routes/loteriaRoutes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/', healthRoutes);
app.use('/api/co-learning', coLearningRoutes);
app.use('/api/loteria', loteriaRoutes);

app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: 'RESOURCE_NOT_FOUND',
      message: 'Route not found.',
      details: {},
    },
  });
});

export default app;
