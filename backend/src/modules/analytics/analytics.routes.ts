import { Router } from 'express';
import { analytics } from './analytics.controller.js';

export const analyticsRouter = Router({ mergeParams: true });

analyticsRouter.get('/', analytics);
