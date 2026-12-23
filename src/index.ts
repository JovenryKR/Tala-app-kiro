import express, { Express, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from 'dotenv';
import { logger } from './utils/logger.js';

config();

const app: Express = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (_req: Request, res: Response): void => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: Error, _req: Request, res: Response): void => {
  logger.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(port, (): void => {
  logger.info(`Server running on http://localhost:${port}`);
});
