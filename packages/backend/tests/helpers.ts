import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/db.js';

export const TEST_USER = {
  email: 'test@example.com',
  password: 'password123',
  fullName: 'Test User',
};

export const TEST_DEVICE_ID = 'test-device-id-123';

export async function createTestUser(overrides: Partial<typeof TEST_USER> = {}) {
  const data = { ...TEST_USER, ...overrides };
  const passwordHash = await bcrypt.hash(data.password, 10);

  return prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      fullName: data.fullName,
      verificationStatus: {
        create: { status: 'NOT_STARTED' },
      },
    },
  });
}

export async function createTestSession(
  userId: string,
  deviceId: string,
  refreshTokenHash: string,
  options: {
    status?: string;
    previousRefreshTokenHash?: string;
    expiresAt?: Date;
  } = {}
) {
  return prisma.session.create({
    data: {
      userId,
      deviceId,
      refreshTokenHash,
      status: options.status || 'ACTIVE',
      previousRefreshTokenHash: options.previousRefreshTokenHash,
      expiresAt: options.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });
}
