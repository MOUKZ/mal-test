import express from 'express';
import { requestIdMiddleware } from './middleware/requestId.middleware.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { authRoutes } from './routes/auth.routes.js';
import { v1Routes } from './routes/v1.routes.js';
import { logger } from './lib/logger.js';

export const app = express();

// Body parsing
app.use(express.json());

// Request ID for tracing
app.use(requestIdMiddleware);

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info({
      requestId: req.requestId,
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
    });
  });
  next();
});

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Routes
app.use('/v1/auth', authRoutes);
app.use('/v1', v1Routes);

// Error handling
app.use(errorMiddleware);
