import bcrypt from 'bcrypt';
import { prisma } from '../lib/db.js';
import { AppError } from '../types/index.js';
import { hashRefreshToken, generateRefreshToken } from '../lib/crypto.js';
import { signAccessToken, getAccessTokenExpiry, getRefreshTokenExpiry } from '../lib/jwt.js';
import { config } from '../config/index.js';

export const authService = {
  async login(email: string, password: string, deviceId: string) {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
    }

    // Single device policy: revoke all active sessions
    await prisma.session.updateMany({
      where: { userId: user.id, status: 'ACTIVE' },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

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
        throw new AppError(
          'TOKEN_REUSE_DETECTED',
          'Refresh token reuse detected. Session revoked for security.',
          401
        );
      }

      throw new AppError('INVALID_GRANT', 'Invalid refresh token', 401);
    }

    // Check session status
    if (session.status === 'REVOKED') {
      throw new AppError('SESSION_REVOKED', 'Session has been revoked', 401);
    }

    if (session.status === 'EXPIRED' || session.expiresAt < new Date()) {
      await prisma.session.update({
        where: { id: session.id },
        data: { status: 'EXPIRED' },
      });
      throw new AppError('INVALID_GRANT', 'Refresh token expired', 401);
    }

    // Validate device
    if (session.deviceId !== deviceId) {
      await prisma.session.update({
        where: { id: session.id },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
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

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresAt: getAccessTokenExpiry().toISOString(),
    };
  },
};
