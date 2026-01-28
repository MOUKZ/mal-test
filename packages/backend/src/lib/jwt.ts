import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

export interface JwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}

export function signAccessToken(payload: { id: string; email: string }): string {
  return jwt.sign(
    { sub: payload.id, email: payload.email },
    config.JWT_SECRET,
    { expiresIn: config.JWT_ACCESS_EXPIRES_IN }
  );
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, config.JWT_SECRET) as JwtPayload;
}

export function getAccessTokenExpiry(): Date {
  return new Date(Date.now() + config.JWT_ACCESS_EXPIRES_IN * 1000);
}

export function getRefreshTokenExpiry(): Date {
  return new Date(Date.now() + config.JWT_REFRESH_EXPIRES_IN * 1000);
}
