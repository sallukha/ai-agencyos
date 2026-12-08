import type { NextFunction, Request, Response } from 'express';
import { createHash } from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { EmbeddingError, embedQuery } from '../../integrations/gemini/embeddings.js';
import { readFileStream, removeFile, saveFile, STORAGE_PROVIDER } from '../../integrations/storage/local.storage.js';
import { beginDeleteDocument, createDocument, finishDeleteDocument, findDocument, listDocuments } from './documents.model.js';
import { enqueueIndexing } from './documents.indexer.js';
import { deleteChunksForDocument, searchChunks } from './documents.indexing.model.js';

const MAX_BYTES = env.MAX_UPLOAD_MB * 1024 * 1024;

// File memory mein aati hai (max limit tak). Jaanch ke baad hi disk par jaati hai.
const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 5, parts: 7 },
}).single('file');

export function receiveFile(req: Request, res: Response, next: NextFunction) {
  receive(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const tooBig = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooBig ? 413 : 400).json({
        error: { message: tooBig ? `File is too large. Maximum size is ${env.MAX_UPLOAD_MB} MB.` : 'Invalid upload request.' },
      });
    }
    if (error) return next(error);
    return next();
  });
}

const isText = (buffer: Buffer) => !buffer.subarray(0, 8192).includes(0);
const ALLOWED: Record<string, { mime: string; looksValid: (buffer: Buffer) => boolean }> = {
  '.pdf': { mime: 'application/pdf', looksValid: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-' },
  '.docx': {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    looksValid: (b) => b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04,
  },
  '.txt': { mime: 'text/plain', looksValid: isText },
  '.csv': { mime: 'text/csv', looksValid: isText },
};

// Naam saaf karta hai. Type extension aur file ke asli shuruati bytes se tay hota hai, browser ke bataye type se nahi.
function inspect(originalName: string, data: Buffer) {
  const fileName = path.basename(originalName.replace(/\\/g, '/')).replace(/[\u0000-\u001f]/g, '').slice(0, 255);
  const rule = ALLOWED[path.extname(fileName).toLowerCase()];
  if (!fileName || !rule) return { ok: false as const, message: 'Only PDF, DOCX, TXT and CSV files are allowed.' };
  if (data.length === 0) return { ok: false as const, message: 'The file is empty.' };
  if (!rule.looksValid(data)) return { ok: false as const, message: 'The file content does not match its type.' };
  return { ok: true as const, fileName, mime: rule.mime };
}

const uploadSchema = z.object({
  clientId: z.string().trim().min(1).max(64),
  category: z.string().trim().max(80).optional(),
});
const listSchema = z.object({ clientId: z.string().trim().min(1).max(64).optional() });

const notFound = (res: Response, what = 'Document') => res.status(404).json({ error: { message: `${what} not found.` } });

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = listSchema.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: { message: 'Invalid filter.' } });
    return res.json({ data: { documents: await listDocuments(req.agencyId!, parsed.data.clientId ?? null) } });
  } catch (error) { return next(error); }
}

export async function upload(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = uploadSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { message: 'Please choose a client.', fields: parsed.error.flatten().fieldErrors } });
    if (!req.file) return res.status(400).json({ error: { message: 'Please choose a file.' } });

    const checked = inspect(req.file.originalname, req.file.buffer);
    if (!checked.ok) return res.status(400).json({ error: { message: checked.message } });

    const agencyId = req.agencyId!;
    const storageKey = await saveFile(agencyId, req.file.buffer);
    let document;
    try {
      document = await createDocument(agencyId, parsed.data.clientId, req.userId!, {
        fileName: checked.fileName,
        mimeType: checked.mime,
        fileSizeBytes: req.file.size,
        storageProvider: STORAGE_PROVIDER,
        storageKey,
        checksum: createHash('sha256').update(req.file.buffer).digest('hex'),
        category: parsed.data.category,
      });
    } catch (error) {
      await removeFile(storageKey).catch(() => undefined);
      throw error;
    }
    if (!document) {
      await removeFile(storageKey).catch(() => undefined);
      return notFound(res, 'Client');
    }
    enqueueIndexing(agencyId, document.id);
    return res.status(201).json({ data: { document } });
  } catch (error) { return next(error); }
}

export async function download(req: Request, res: Response, next: NextFunction) {
  try {
    const document = await findDocument(req.agencyId!, String(req.params.documentId));
    if (!document) return notFound(res);
    const stream = readFileStream(document.storageKey);
    stream.on('error', (error) => (res.headersSent ? res.destroy() : next(error)));
    res.attachment(document.fileName);
    res.type(document.mimeType);
    res.setHeader('Content-Length', String(document.fileSizeBytes));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return void stream.pipe(res);
  } catch (error) { return next(error); }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const agencyId = req.agencyId!;
    const documentId = String(req.params.documentId);
    const storageKey = await beginDeleteDocument(agencyId, documentId);
    if (!storageKey) return notFound(res);
    await deleteChunksForDocument(agencyId, documentId);
    await removeFile(storageKey);
    await finishDeleteDocument(agencyId, documentId);
    return res.json({ data: { message: 'Document deleted.' } });
  } catch (error) { return next(error); }
}

export async function reindex(req: Request, res: Response, next: NextFunction) {
  try {
    const document = await findDocument(req.agencyId!, String(req.params.documentId));
    if (!document) return notFound(res);
    enqueueIndexing(req.agencyId!, document.id);
    return res.status(202).json({ data: { message: 'Indexing started.' } });
  } catch (error) { return next(error); }
}

const searchSchema = z.object({
  query: z.string().trim().min(2).max(500),
  clientId: z.string().trim().min(1).max(64).optional(),
  limit: z.number().int().min(1).max(10).optional(),
});

export async function search(req: Request, res: Response, next: NextFunction) {
  try {
  const parsed = searchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { message: 'Please enter a question (2 to 500 characters).' } });
  }
  const { query, clientId, limit } = parsed.data;
  const vector = await embedQuery(query);
  const results = await searchChunks(req.agencyId!, clientId ?? null, vector, limit ?? 5);
  return res.json({ data: { results } });
  } catch (error) {
  if (error instanceof EmbeddingError) {
    return res.status(503).json({ error: { message: 'Search is temporarily unavailable.' } });
  }
  return next(error);
  }
}