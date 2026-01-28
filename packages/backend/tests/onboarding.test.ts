import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/db.js';
import { createTestUser, TEST_USER, TEST_DEVICE_ID } from './helpers.js';

const VALID_DRAFT = {
  profile: {
    fullName: 'John Doe',
    dateOfBirth: '1990-05-15',
    nationality: 'US',
  },
  document: {
    documentType: 'PASSPORT',
    documentNumber: 'P12345678',
  },
  address: {
    addressLine1: '123 Main St',
    city: 'Springfield',
    country: 'US',
  },
  consents: {
    termsAccepted: true,
  },
};

async function loginAndGetToken() {
  await createTestUser();

  const loginResponse = await request(app)
    .post('/v1/auth/login')
    .send({
      email: TEST_USER.email,
      password: TEST_USER.password,
      deviceId: TEST_DEVICE_ID,
    });

  return loginResponse.body.session.accessToken;
}

describe('POST /v1/onboarding/submit', () => {
  it('returns submissionId on valid draft', async () => {
    const accessToken = await loginAndGetToken();

    const response = await request(app)
      .post('/v1/onboarding/submit')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceId: TEST_DEVICE_ID,
        draft: VALID_DRAFT,
      });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      submissionId: expect.any(String),
      status: 'RECEIVED',
    });

    // Verify submission stored in DB
    const submission = await prisma.onboardingSubmission.findFirst();
    expect(submission).not.toBeNull();
    expect(submission?.fullName).toBe(VALID_DRAFT.profile.fullName);
  });

  it('sets verification status to IN_PROGRESS after submission', async () => {
    const accessToken = await loginAndGetToken();

    await request(app)
      .post('/v1/onboarding/submit')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceId: TEST_DEVICE_ID,
        draft: VALID_DRAFT,
      });

    const verificationStatus = await prisma.verificationStatus.findFirst();
    expect(verificationStatus?.status).toBe('IN_PROGRESS');
  });

  it('returns VALIDATION_ERROR with fieldErrors on missing required fields', async () => {
    const accessToken = await loginAndGetToken();

    const response = await request(app)
      .post('/v1/onboarding/submit')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceId: TEST_DEVICE_ID,
        draft: {
          profile: {
            fullName: '',
            dateOfBirth: 'invalid-date',
            nationality: '',
          },
          document: {
            documentType: 'INVALID',
            documentNumber: '',
          },
          address: {
            addressLine1: '',
            city: '',
            country: '',
          },
          consents: {
            termsAccepted: false,
          },
        },
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.fieldErrors).toBeDefined();

    // Check specific field errors
    const fieldErrors = response.body.error.details.fieldErrors;
    expect(fieldErrors['draft.profile.fullName']).toBeDefined();
    expect(fieldErrors['draft.consents.termsAccepted']).toBeDefined();
  });

  it('returns ALREADY_SUBMITTED on duplicate submission', async () => {
    const accessToken = await loginAndGetToken();

    // First submission
    const firstResponse = await request(app)
      .post('/v1/onboarding/submit')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceId: TEST_DEVICE_ID,
        draft: VALID_DRAFT,
      });
    expect(firstResponse.status).toBe(200);

    // Second submission - should fail
    const secondResponse = await request(app)
      .post('/v1/onboarding/submit')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceId: TEST_DEVICE_ID,
        draft: VALID_DRAFT,
      });

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.error.code).toBe('ALREADY_SUBMITTED');
  });

  it('returns UNAUTHORIZED without token', async () => {
    const response = await request(app)
      .post('/v1/onboarding/submit')
      .send({
        deviceId: TEST_DEVICE_ID,
        draft: VALID_DRAFT,
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe('GET /v1/verification/status', () => {
  it('returns NOT_STARTED for new user', async () => {
    const accessToken = await loginAndGetToken();

    const response = await request(app)
      .get('/v1/verification/status')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('NOT_STARTED');
    expect(response.body.updatedAt).toBeDefined();
    expect(response.body.details.reasons).toEqual([]);
  });

  it('returns IN_PROGRESS after submission', async () => {
    const accessToken = await loginAndGetToken();

    // Submit onboarding
    await request(app)
      .post('/v1/onboarding/submit')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceId: TEST_DEVICE_ID,
        draft: VALID_DRAFT,
      });

    // Check status
    const response = await request(app)
      .get('/v1/verification/status')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('IN_PROGRESS');
  });
});
