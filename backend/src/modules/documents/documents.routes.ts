import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { download, list, receiveFile, reindex, remove, search, upload } from './documents.controller.js';

export const documentsRouter = Router({ mergeParams: true });
documentsRouter.get('/', list);
documentsRouter.get('/:documentId/download', download);
documentsRouter.post('/', requireRole('OWNER', 'ADMIN', 'EDITOR'), receiveFile, upload);
documentsRouter.post('/search', search);
documentsRouter.post('/:documentId/reindex', requireRole('OWNER', 'ADMIN', 'EDITOR'), reindex);
documentsRouter.delete('/:documentId', requireRole('OWNER', 'ADMIN', 'EDITOR'), remove);