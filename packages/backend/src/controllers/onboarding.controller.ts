import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { submitOnboardingSchema } from '../schemas/onboarding.schema.js';
import { onboardingService } from '../services/onboarding.service.js';

export const onboardingController = {
  async submit(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = submitOnboardingSchema.parse(req.body);
      const result = await onboardingService.submit(
        req.user!.id,
        input.deviceId,
        input.draft
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};
