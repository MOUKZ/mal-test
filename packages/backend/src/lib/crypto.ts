import crypto from 'crypto';
import { config } from '../config/index.js';

/**
 * Hash a refresh token using HMAC-SHA256
 * Fast and secure for high-entropy tokens (brute force is impossible)
 */
export function hashRefreshToken(token: string): string {
  return crypto
    .createHmac('sha256', config.REFRESH_TOKEN_SECRET)
    .update(token)
    .digest('hex');
}

/**
 * Generate a cryptographically secure refresh token
 * 48 bytes = 384 bits of entropy
 */
export function generateRefreshToken(): string {
  return crypto.randomBytes(48).toString('hex');
}
