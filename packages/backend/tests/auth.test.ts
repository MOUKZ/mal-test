import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/db.js';
import { createTestUser, TEST_USER, TEST_DEVICE_ID } from './helpers.js';

describe('POST /v1/auth/login', () => {
  it('returns user and session on valid credentials', async () => {
    await createTestUser();

    const response = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: TEST_USER.password,
        deviceId: TEST_DEVICE_ID,
      });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      email: TEST_USER.email,
      fullName: TEST_USER.fullName,
    });
    expect(response.body.user.id).toBeDefined();
    expect(response.body.session).toMatchObject({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      expiresAt: expect.any(String),
    });
  });

  it('returns INVALID_CREDENTIALS on wrong password', async () => {
    await createTestUser();

    const response = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: 'wrong-password',
        deviceId: TEST_DEVICE_ID,
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns INVALID_CREDENTIALS on unknown email (no user enumeration)', async () => {
    const response = await request(app)
      .post('/v1/auth/login')
      .send({
        email: 'unknown@example.com',
        password: 'password123',
        deviceId: TEST_DEVICE_ID,
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns VALIDATION_ERROR on missing fields', async () => {
    const response = await request(app)
      .post('/v1/auth/login')
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.fieldErrors).toBeDefined();
  });

  it('revokes all previous sessions on login (single device policy)', async () => {
    const user = await createTestUser();

    // First login
    const firstLogin = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: TEST_USER.password,
        deviceId: 'device-1',
      });
    expect(firstLogin.status).toBe(200);

    // Second login with different device
    const secondLogin = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: TEST_USER.password,
        deviceId: 'device-2',
      });
    expect(secondLogin.status).toBe(200);

    // Check that first session is revoked
    const sessions = await prisma.session.findMany({
      where: { userId: user.id },
      orderBy: { issuedAt: 'asc' },
    });

    expect(sessions).toHaveLength(2);
    expect(sessions[0].status).toBe('REVOKED');
    expect(sessions[1].status).toBe('ACTIVE');
  });
});

describe('GET /v1/me', () => {
  it('returns user on valid access token', async () => {
    await createTestUser();

    // Login to get token
    const loginResponse = await request(app)
      .post('/v1/auth/login')
      .send({
        email: TEST_USER.email,
        password: TEST_USER.password,
        deviceId: TEST_DEVICE_ID,
      });

    const { accessToken } = loginResponse.body.session;

    // Use token to get user
    const response = await request(app)
      .get('/v1/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.email).toBe(TEST_USER.email);
    expect(response.body.fullName).toBe(TEST_USER.fullName);
  });

  it('returns UNAUTHORIZED on missing token', async () => {
    const response = await request(app).get('/v1/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns UNAUTHORIZED on invalid token', async () => {
    const response = await request(app)
      .get('/v1/me')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
