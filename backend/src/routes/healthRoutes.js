import { Router } from 'express';

const healthRoutes = Router();

healthRoutes.get('/', (_req, res) => {
  res.status(200).json({
    message: 'welcome to (new) puente api!',
  });
});

export default healthRoutes;
