import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../types/index.js';
import { logger } from '../lib/logger.js';

export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const requestId = req.requestId;

  // AppError - known application error
  if (err instanceof AppError) {
    logger.warn({ requestId, code: err.code, message: err.message }, 'Application error');
    return res.status(err.statusCode).json(err.toResponse());
  }

  // Zod validation error
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    err.errors.forEach((e) => {
      const path = e.path.join('.');
      fieldErrors[path] = e.message;
    });

    logger.warn({ requestId, fieldErrors }, 'Validation error');
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: { fieldErrors },
      },
    });
  }

  // Unknown error - don't leak internals
  logger.error({ requestId, err: err.message, stack: err.stack }, 'Unhandled error');
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}
