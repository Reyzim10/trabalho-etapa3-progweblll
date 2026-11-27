import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import appointmentRoutes from './routes/appointmentRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { authenticateToken } from './middlewares/authMiddleware.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { config } from './config/config.js';

const app = express();

app.use(express.json({ limit: '10kb' }));

app.get('/api/health', authenticateToken, (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.use(errorHandler);

export default app;

const isEntryPoint = process.argv[1]
  && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isEntryPoint) {
  app.listen(config.port, () => {
    console.log(`API disponível em http://localhost:${config.port}`);
  });
}