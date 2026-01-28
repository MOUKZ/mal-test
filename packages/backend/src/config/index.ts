import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../../.env') });

export const config = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',

  DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',

  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret',
  JWT_ACCESS_EXPIRES_IN: parseInt(process.env.JWT_ACCESS_EXPIRES_IN || '600', 10), // 10 minutes
  JWT_REFRESH_EXPIRES_IN: parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '2592000', 10), // 30 days

  REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET || 'dev-refresh-secret',

  LOG_LEVEL: process.env.LOG_LEVEL || 'info',

  // Demo: Auto-approve delay in ms (default 1 minute)
  DEMO_AUTO_APPROVE_DELAY_MS: parseInt(process.env.DEMO_AUTO_APPROVE_DELAY_MS || '60000', 10),
} as const;
