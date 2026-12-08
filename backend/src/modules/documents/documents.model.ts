import { pool } from '../../database/pool.js';

export type DocumentStatus = 'UPLOADED' | 'QUEUED' | 'PROCESSING' | 'READY' | 'FAILED' | 'DELETING' | 'DELETED';

export interface DocumentRecord {
  id: string; clientId: string; fileName: string; mimeType: string; fileSizeBytes: number;
  category: string | null; status: DocumentStatus; pageCount: number | null;
  createdAt: Date; lastIndexedAt: Date | null;
  errorMessage: string | null; chunkCount: number;
}
export interface DocumentWithKey extends DocumentRecord { storageKey: string }

export interface NewDocument {
  fileName: string; mimeType: string; fileSizeBytes: number;
  storageProvider: string; storageKey: string; checksum: string; category?: string;
}

// storageKey bahar nahi bhejte, isliye public list alag hai
const PUBLIC = `id, "clientId", "fileName", "mimeType", "fileSizeBytes"::integer AS "fileSizeBytes",
  category, status, "pageCount", "createdAt", "lastIndexedAt", "errorMessage",
  (SELECT count(*)::integer FROM "DocumentChunk" ch WHERE ch."documentId" = "Document".id) AS "chunkCount"`;

export async function listDocuments(agencyId: string, clientId: string | null): Promise<DocumentRecord[]> {
  const { rows } = await pool.query<DocumentRecord>(
    `SELECT ${PUBLIC} FROM "Document"
     WHERE "agencyId" = $1 AND ($2::text IS NULL OR "clientId" = $2)
       AND status NOT IN ('DELETING', 'DELETED')
     ORDER BY "createdAt" DESC`,
    [agencyId, clientId],
  );
  return rows;
}

export async function findDocument(agencyId: string, documentId: string): Promise<DocumentWithKey | null> {
  const { rows } = await pool.query<DocumentWithKey>(
    `SELECT ${PUBLIC}, "storageKey" FROM "Document"
     WHERE "agencyId" = $1 AND id = $2 AND status NOT IN ('DELETING', 'DELETED')`,
    [agencyId, documentId],
  );
  return rows[0] ?? null;
}

// Client usi agency ka aur archived nahi ho, tabhi row banti hai. Nahi to null.
export async function createDocument(
  agencyId: string, clientId: string, userId: string, data: NewDocument,
): Promise<DocumentRecord | null> {
  const { rows } = await pool.query<DocumentRecord>(
    `INSERT INTO "Document" ("agencyId", "clientId", "uploadedByUserId", "fileName", "mimeType",
       "fileSizeBytes", "storageProvider", "storageKey", checksum, category)
     SELECT $1::text, c.id, $3::text, $4::text, $5::text, $6::bigint, $7::text, $8::text, $9::text, $10::text
     FROM "Client" c
     WHERE c.id = $2 AND c."agencyId" = $1 AND c.status <> 'ARCHIVED'
     RETURNING ${PUBLIC}`,
    [agencyId, clientId, userId, data.fileName, data.mimeType, data.fileSizeBytes,
     data.storageProvider, data.storageKey, data.checksum, data.category ?? null],
  );
  return rows[0] ?? null;
}

// Delete 2 step mein: pehle DELETING, file hatne ke baad DELETED.
// File hatane mein dikkat aaye to row DELETING rehti hai aur dobara try ho sakta hai.
export async function beginDeleteDocument(agencyId: string, documentId: string): Promise<string | null> {
  const { rows } = await pool.query<{ storageKey: string }>(
    `UPDATE "Document" SET status = 'DELETING', "updatedAt" = NOW()
     WHERE "agencyId" = $1 AND id = $2 AND status <> 'DELETED' RETURNING "storageKey"`,
    [agencyId, documentId],
  );
  return rows[0]?.storageKey ?? null;
}

export async function finishDeleteDocument(agencyId: string, documentId: string): Promise<void> {
  await pool.query(
    `UPDATE "Document" SET status = 'DELETED', "updatedAt" = NOW() WHERE "agencyId" = $1 AND id = $2`,
    [agencyId, documentId],
  );
}