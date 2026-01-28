import bcrypt from 'bcrypt';
import { prisma } from '../lib/db.js';
import { AppError } from '../types/index.js';
import { hashRefreshToken, generateRefreshToken } from '../lib/crypto.js';
import { signAccessToken, getAccessTokenExpiry, getRefreshTokenExpiry } from '../lib/jwt.js';
import { logger } from '../lib/logger.js';

export const authService = {
  async login(email: string, password: string, deviceId: string) {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      logger.warn({ event: 'login_failed', reason: 'invalid_credentials' }, 'Login attempt failed');
      throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
    }

    // Single device policy: revoke all active sessions
    const revokedSessions = await prisma.session.updateMany({
      where: { userId: user.id, status: 'ACTIVE' },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

    if (revokedSessions.count > 0) {
      logger.info(
        { event: 'sessions_revoked', userId: user.id, count: revokedSessions.count, reason: 'single_device_policy' },
        'Previous sessions revoked on new login'
      );
    }

    // Generate tokens
    const refreshToken = generateRefreshToken();
    const accessToken = signAccessToken({ id: user.id, email: user.email });

    // Create new session
    await prisma.session.create({
      data: {
        userId: user.id,
        deviceId,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt: getRefreshTokenExpiry(),
      },
    });

    logger.info({ event: 'login_success', userId: user.id }, 'User logged in successfully');

    return {
      user: { id: user.id, email: user.email, fullName: user.fullName },
      session: {
        accessToken,
        refreshToken,
        expiresAt: getAccessTokenExpiry().toISOString(),
      },
    };
  },

  async refresh(refreshToken: string, deviceId: string) {
    const tokenHash = hashRefreshToken(refreshToken);

    // Check current token
    let session = await prisma.session.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { user: true },
    });

    // If not found, check if it's a previous token (reuse detection)
    if (!session) {
      session = await prisma.session.findFirst({
        where: { previousRefreshTokenHash: tokenHash },
        include: { user: true },
      });

      if (session) {
        // REUSE DETECTED: revoke session
        await prisma.session.update({
          where: { id: session.id },
          data: { status: 'REVOKED', revokedAt: new Date() },
        });
        logger.warn(
          { event: 'token_reuse_detected', userId: session.userId, sessionId: session.id },
          'Refresh token reuse detected - session revoked'
        );
        throw new AppError(
          'TOKEN_REUSE_DETECTED',
          'Refresh token reuse detected. Session revoked for security.',
          401
        );
      }

      logger.warn({ event: 'refresh_failed', reason: 'invalid_token' }, 'Invalid refresh token');
      throw new AppError('INVALID_GRANT', 'Invalid refresh token', 401);
    }

    // Check session status
    if (session.status === 'REVOKED') {
      logger.warn(
        { event: 'refresh_failed', userId: session.userId, sessionId: session.id, reason: 'session_revoked' },
        'Refresh attempted on revoked session'
      );
      throw new AppError('SESSION_REVOKED', 'Session has been revoked', 401);
    }

    if (session.status === 'EXPIRED' || session.expiresAt < new Date()) {
      await prisma.session.update({
        where: { id: session.id },
        data: { status: 'EXPIRED' },
      });
      logger.info(
        { event: 'session_expired', userId: session.userId, sessionId: session.id },
        'Session expired'
      );
      throw new AppError('INVALID_GRANT', 'Refresh token expired', 401);
    }

    // Validate device
    if (session.deviceId !== deviceId) {
      await prisma.session.update({
        where: { id: session.id },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
      logger.warn(
        { event: 'device_mismatch', userId: session.userId, sessionId: session.id },
        'Device mismatch detected - session revoked'
      );
      throw new AppError(
        'DEVICE_MISMATCH',
        'Device mismatch. Session revoked for security.',
        401
      );
    }

    // Rotate token
    const newRefreshToken = generateRefreshToken();
    const newAccessToken = signAccessToken({
      id: session.user.id,
      email: session.user.email,
    });

    await prisma.session.update({
      where: { id: session.id },
      data: {
        previousRefreshTokenHash: session.refreshTokenHash,
        refreshTokenHash: hashRefreshToken(newRefreshToken),
        refreshCounter: { increment: 1 },
        lastUsedAt: new Date(),
      },
    });

    logger.debug(
      { event: 'token_refresh_success', userId: session.userId, sessionId: session.id },
      'Token refreshed successfully'
    );

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresAt: getAccessTokenExpiry().toISOString(),
    };
  },
};
