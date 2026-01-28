import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { onboardingService } from '../services/onboarding.service.js';

export const verificationController = {
  async getStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const status = await onboardingService.getVerificationStatus(req.user!.id);
      res.json(status);
    } catch (error) {
      next(error);
    }
  },
};
