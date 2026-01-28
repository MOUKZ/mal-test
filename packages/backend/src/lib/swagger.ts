import swaggerJsdoc from 'swagger-jsdoc';
import { config } from '../config/index.js';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'eKYC API',
      version: '1.0.0',
      description: 'Electronic Know Your Customer (eKYC) API for identity verification',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.PORT}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT access token',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Error code' },
            message: { type: 'string', description: 'Human readable message' },
            details: { type: 'object', description: 'Additional error details' },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'User ID' },
            email: { type: 'string', format: 'email' },
            fullName: { type: 'string' },
          },
        },
        Session: {
          type: 'object',
          properties: {
            accessToken: { type: 'string', description: 'JWT access token' },
            refreshToken: { type: 'string', description: 'Opaque refresh token' },
            expiresAt: { type: 'string', format: 'date-time' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password', 'deviceId'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            deviceId: { type: 'string', description: 'Unique device identifier' },
          },
        },
        LoginResponse: {
          type: 'object',
          properties: {
            user: { $ref: '#/components/schemas/User' },
            session: { $ref: '#/components/schemas/Session' },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['email', 'password', 'fullName', 'deviceId'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            fullName: { type: 'string' },
            deviceId: { type: 'string' },
          },
        },
        RefreshRequest: {
          type: 'object',
          required: ['refreshToken', 'deviceId'],
          properties: {
            refreshToken: { type: 'string' },
            deviceId: { type: 'string' },
          },
        },
        RefreshResponse: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
            expiresAt: { type: 'string', format: 'date-time' },
          },
        },
        OnboardingDraft: {
          type: 'object',
          required: ['profile', 'document', 'address', 'consents'],
          properties: {
            profile: {
              type: 'object',
              required: ['fullName', 'dateOfBirth', 'nationality'],
              properties: {
                fullName: { type: 'string' },
                dateOfBirth: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
                nationality: { type: 'string' },
              },
            },
            document: {
              type: 'object',
              required: ['documentType', 'documentNumber'],
              properties: {
                documentType: { type: 'string', enum: ['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE'] },
                documentNumber: { type: 'string' },
              },
            },
            address: {
              type: 'object',
              required: ['addressLine1', 'city', 'country'],
              properties: {
                addressLine1: { type: 'string' },
                city: { type: 'string' },
                country: { type: 'string' },
              },
            },
            consents: {
              type: 'object',
              required: ['termsAccepted'],
              properties: {
                termsAccepted: { type: 'boolean' },
              },
            },
          },
        },
        OnboardingSubmitRequest: {
          type: 'object',
          required: ['deviceId', 'draft'],
          properties: {
            deviceId: { type: 'string' },
            draft: { $ref: '#/components/schemas/OnboardingDraft' },
          },
        },
        OnboardingSubmitResponse: {
          type: 'object',
          properties: {
            submissionId: { type: 'string' },
            status: { type: 'string', enum: ['RECEIVED'] },
          },
        },
        VerificationStatus: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['NOT_STARTED', 'IN_PROGRESS', 'APPROVED', 'REJECTED', 'MANUAL_REVIEW'],
            },
            updatedAt: { type: 'string', format: 'date-time' },
            details: {
              type: 'object',
              properties: {
                reasons: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
      },
    },
    tags: [
      { name: 'Health', description: 'Health check endpoints' },
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'User', description: 'User endpoints' },
      { name: 'Onboarding', description: 'KYC onboarding endpoints' },
      { name: 'Verification', description: 'Verification status endpoints' },
    ],
  },
  apis: ['./src/routes/*.ts', './src/app.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
