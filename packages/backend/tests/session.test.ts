import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/db.js';
import { hashRefreshToken } from '../src/lib/crypto.js';
import { createTestUser, createTestSession, TEST_USER, TEST_DEVICE_ID } from './helpers.js';

describe('POST /v1/auth/refresh', () => {
  it('returns new token pair on valid refresh (token rotation)', async () => {
    await createTestUser();

    // Login
    const loginResponse = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: TEST_USER.password,
        deviceId: TEST_DEVICE_ID,
      });

    const { refreshToken: oldRefreshToken } = loginResponse.body.session;

    // Refresh
    const response = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: oldRefreshToken,
        deviceId: TEST_DEVICE_ID,
      });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      expiresAt: expect.any(String),
    });

    // New refresh token should be different (rotation)
    expect(response.body.refreshToken).not.toBe(oldRefreshToken);
  });

  it('invalidates old refresh token after rotation (reuse detection)', async () => {
    await createTestUser();

    // Login
    const loginResponse = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: TEST_USER.password,
        deviceId: TEST_DEVICE_ID,
      });

    const { refreshToken: oldRefreshToken } = loginResponse.body.session;

    // First refresh - should succeed
    const firstRefresh = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: oldRefreshToken,
        deviceId: TEST_DEVICE_ID,
      });
    expect(firstRefresh.status).toBe(200);

    // Try to use old token again - should fail with TOKEN_REUSE_DETECTED
    const secondRefresh = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: oldRefreshToken,
        deviceId: TEST_DEVICE_ID,
      });

    expect(secondRefresh.status).toBe(401);
    expect(secondRefresh.body.error.code).toBe('TOKEN_REUSE_DETECTED');

    // Session should be revoked
    const sessions = await prisma.session.findMany();
    expect(sessions[0].status).toBe('REVOKED');
  });

  it('returns DEVICE_MISMATCH when deviceId differs', async () => {
    await createTestUser();

    // Login with device-1
    const loginResponse = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: TEST_USER.password,
        deviceId: 'device-1',
      });

    const { refreshToken } = loginResponse.body.session;

    // Try to refresh with device-2
    const response = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken,
        deviceId: 'device-2',
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('DEVICE_MISMATCH');

    // Session should be revoked
    const sessions = await prisma.session.findMany();
    expect(sessions[0].status).toBe('REVOKED');
  });

  it('returns INVALID_GRANT on expired refresh token', async () => {
    const user = await createTestUser();

    // Create session with expired token
    const expiredToken = 'expired-token-123';
    await createTestSession(user.id, TEST_DEVICE_ID, hashRefreshToken(expiredToken), {
      expiresAt: new Date(Date.now() - 1000), // Already expired
    });

    const response = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: expiredToken,
        deviceId: TEST_DEVICE_ID,
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_GRANT');
  });

  it('returns INVALID_GRANT on unknown refresh token', async () => {
    await createTestUser();

    const response = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: 'unknown-token',
        deviceId: TEST_DEVICE_ID,
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_GRANT');
  });

  it('returns SESSION_REVOKED when session was revoked', async () => {
    const user = await createTestUser();

    // Create revoked session
    const revokedToken = 'revoked-token-123';
    await createTestSession(user.id, TEST_DEVICE_ID, hashRefreshToken(revokedToken), {
      status: 'REVOKED',
    });

    const response = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: revokedToken,
        deviceId: TEST_DEVICE_ID,
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('SESSION_REVOKED');
  });
});

describe('Token Reuse Detection Scenario', () => {
  it('detects reuse when attacker uses stolen token after legitimate refresh', async () => {
    /*
     * Scenario:
     * 1. User logs in, gets refresh token T1
     * 2. Attacker steals T1
     * 3. User refreshes legitimately: T1 -> T2 (T1 becomes previous)
     * 4. Attacker tries to use T1
     * 5. System detects T1 is previousRefreshTokenHash
     * 6. Session revoked - both attacker and user kicked out
     */

    await createTestUser();

    // Step 1: User logs in
    const loginResponse = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: TEST_USER.password,
        deviceId: TEST_DEVICE_ID,
      });

    const stolenToken = loginResponse.body.session.refreshToken;

    // Step 3: User refreshes legitimately
    const legitimateRefresh = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: stolenToken,
        deviceId: TEST_DEVICE_ID,
      });
    expect(legitimateRefresh.status).toBe(200);

    const newToken = legitimateRefresh.body.refreshToken;

    // Step 4: Attacker tries to use stolen token
    const attackerRefresh = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: stolenToken,
        deviceId: TEST_DEVICE_ID,
      });

    // Step 5 & 6: Detected and revoked
    expect(attackerRefresh.status).toBe(401);
    expect(attackerRefresh.body.error.code).toBe('TOKEN_REUSE_DETECTED');

    // Verify session is revoked
    const session = await prisma.session.findFirst();
    expect(session?.status).toBe('REVOKED');

    // User's new token should also be invalid now
    const userRetry = await request(app)
      .post('/v1/auth/refresh')
      .send({
        refreshToken: newToken,
        deviceId: TEST_DEVICE_ID,
      });

    expect(userRetry.status).toBe(401);
    expect(userRetry.body.error.code).toBe('SESSION_REVOKED');
  });
});
