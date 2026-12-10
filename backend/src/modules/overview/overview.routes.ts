import { Router } from 'express';
import { overview } from './overview.controller.js';

export const overviewRouter = Router({ mergeParams: true });

overviewRouter.get('/', overview);
