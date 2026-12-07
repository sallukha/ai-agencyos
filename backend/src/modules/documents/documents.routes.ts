import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { download, list, receiveFile, remove, upload } from './documents.controller.js';

export const documentsRouter = Router({ mergeParams: true });
documentsRouter.get('/', list);
documentsRouter.get('/:documentId/download', download);
documentsRouter.post('/', requireRole('OWNER', 'ADMIN', 'EDITOR'), receiveFile, upload);
documentsRouter.delete('/:documentId', requireRole('OWNER', 'ADMIN', 'EDITOR'), remove);