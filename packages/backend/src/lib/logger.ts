import pino, { type Logger } from 'pino';
import { config } from '../config/index.js';

// Handle ESM/CJS interop for pino
const pinoLogger = (pino as unknown as typeof pino.default) || pino;

export const logger: Logger = pinoLogger({
  level: config.LOG_LEVEL,
  transport:
    config.NODE_ENV === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            ignore: 'pid,hostname',
            translateTime: 'SYS:standard',
          },
        }
      : undefined,
  redact: {
    paths: ['req.headers.authorization', 'password', 'refreshToken', 'accessToken'],
    censor: '[REDACTED]',
  },
});
