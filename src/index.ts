import express, { Express, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from 'dotenv';
import { logger } from './utils/logger';
import { ApplicationError, APIResponse } from './types/index';
import authRoutes from './routes/auth';
import casesRoutes from './routes/cases';
import lettersRoutes from './routes/letters';
import workflowRoutes from './routes/workflow';
import transmittalRoutes from './routes/transmittals';

config();

const app: Express = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Request logging
app.use((req: Request, res: Response, next: NextFunction): void => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Root redirect to frontend UI when accessed in a browser
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
app.get('/', (_req: Request, res: Response): void => {
  res.redirect(302, frontendUrl);
});

app.get('/favicon.ico', (_req: Request, res: Response): void => {
  res.status(204).end();
});

// Health check
app.get('/health', (_req: Request, res: Response): void => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/auth', authRoutes);
app.use('/cases', casesRoutes);
app.use('/', lettersRoutes);
app.use('/', workflowRoutes);
app.use('/', transmittalRoutes);

// 404 handler
app.use((_req: Request, res: Response): void => {
  res.status(404).json({
    status: 'error',
    error: { code: 'NOT_FOUND', message: 'Endpoint not found' },
    timestamp: new Date(),
  });
});

// Error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof ApplicationError) {
    const response: APIResponse = {
      status: 'error',
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
      timestamp: new Date(),
    };
    res.status(err.statusCode).json(response);
  } else {
    logger.error('Unhandled error', { error: err });
    res.status(500).json({
      status: 'error',
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
      timestamp: new Date(),
    });
  }
});

app.listen(port, (): void => {
  logger.info(`Server running on http://localhost:${port}`);
});
