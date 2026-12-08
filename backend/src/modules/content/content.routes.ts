import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { generate, get, list, remove, update } from './content.controller.js';

export const contentRouter = Router();

const canWrite = requireRole('OWNER', 'ADMIN', 'EDITOR');

contentRouter.get('/', list);
contentRouter.post('/generate', canWrite, generate);
contentRouter.get('/:draftId', get);
contentRouter.patch('/:draftId', canWrite, update);
contentRouter.delete('/:draftId', canWrite, remove);
