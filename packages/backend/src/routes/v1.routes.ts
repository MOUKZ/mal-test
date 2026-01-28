import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { userController } from '../controllers/user.controller.js';
import { onboardingController } from '../controllers/onboarding.controller.js';
import { verificationController } from '../controllers/verification.controller.js';

export const v1Routes = Router();

// All routes below require authentication
v1Routes.use(authMiddleware);

// User
v1Routes.get('/me', userController.me);

// Onboarding
v1Routes.post('/onboarding/submit', onboardingController.submit);

// Verification
v1Routes.get('/verification/status', verificationController.getStatus);
