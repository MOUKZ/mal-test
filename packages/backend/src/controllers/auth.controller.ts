import { Request, Response, NextFunction } from 'express';
import { loginSchema, refreshSchema } from '../schemas/auth.schema.js';
import { authService } from '../services/auth.service.js';

export const authController = {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const input = loginSchema.parse(req.body);
      const result = await authService.login(input.email, input.password, input.deviceId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const input = refreshSchema.parse(req.body);
      const result = await authService.refresh(input.refreshToken, input.deviceId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};
