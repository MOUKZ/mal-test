import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, AppError } from '../types/index.js';
import { verifyAccessToken } from '../lib/jwt.js';
import { logger } from '../lib/logger.js';

export function authMiddleware(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError('UNAUTHORIZED', 'Missing authorization header', 401);
    }

    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new AppError('UNAUTHORIZED', 'Invalid authorization format', 401);
    }

    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }

    // JWT errors
    const err = error as Error;
    if (err.name === 'TokenExpiredError') {
      logger.debug({ requestId: req.requestId }, 'Access token expired');
      return next(new AppError('UNAUTHORIZED', 'Access token expired', 401));
    }

    if (err.name === 'JsonWebTokenError') {
      logger.debug({ requestId: req.requestId }, 'Invalid access token');
      return next(new AppError('UNAUTHORIZED', 'Invalid access token', 401));
    }

    return next(new AppError('UNAUTHORIZED', 'Authentication failed', 401));
  }
}
