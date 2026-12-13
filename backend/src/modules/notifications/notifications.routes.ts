import { Router } from 'express';
import { markRead, notifications } from './notifications.controller.js';

export const notificationsRouter = Router({ mergeParams: true });

notificationsRouter.get('/', notifications);
notificationsRouter.post('/read', markRead);
