import { Router } from 'express';
import { notifications } from './notifications.controller.js';

export const notificationsRouter = Router({ mergeParams: true });

notificationsRouter.get('/', notifications);
