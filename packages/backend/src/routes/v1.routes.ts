import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { userController } from '../controllers/user.controller.js';
import { onboardingController } from '../controllers/onboarding.controller.js';
import { verificationController } from '../controllers/verification.controller.js';

export const v1Routes = Router();

// All routes below require authentication
v1Routes.use(authMiddleware);

/**
 * @openapi
 * /v1/me:
 *   get:
 *     tags: [User]
 *     summary: Get current user
 *     description: Returns the authenticated user's profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
v1Routes.get('/me', userController.me);

/**
 * @openapi
 * /v1/onboarding/submit:
 *   post:
 *     tags: [Onboarding]
 *     summary: Submit KYC onboarding data
 *     description: Submit user's identity documents for verification
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OnboardingSubmitRequest'
 *     responses:
 *       200:
 *         description: Submission received
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OnboardingSubmitResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: Already submitted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
v1Routes.post('/onboarding/submit', onboardingController.submit);

/**
 * @openapi
 * /v1/verification/status:
 *   get:
 *     tags: [Verification]
 *     summary: Get verification status
 *     description: Returns the current KYC verification status for the user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Verification status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/VerificationStatus'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
v1Routes.get('/verification/status', verificationController.getStatus);
