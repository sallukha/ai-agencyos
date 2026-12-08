import { pool } from '../../database/pool.js';

export interface ClaimedDocument {
  id: string;
  clientId: string;
  fileName: string;
  storageKey: string;
}

export interface ChunkToSave {
  index: number;
  content: string;
  tokenCount: number;
}

export async function claimDocumentForIndexing(
  agencyId: string,
  documentId: string
): Promise<ClaimedDocument | null> {
  const { rows } = await pool.query<ClaimedDocument>(
    `UPDATE "Document"
        SET status = 'PROCESSING', "errorCode" = NULL, "errorMessage" = NULL, "updatedAt" = now()
      WHERE id = $2 AND "agencyId" = $1
        AND (
          status IN ('UPLOADED', 'QUEUED', 'FAILED', 'READY')
          OR (status = 'PROCESSING' AND "updatedAt" < now() - interval '10 minutes')
        )
      RETURNING id, "clientId", "fileName", "storageKey"`,
    [agencyId, documentId]
  );
  return rows[0] ?? null;
}

export async function saveChunksAndFinish(input: {
  agencyId: string;
  clientId: string;
  documentId: string;
  chunks: ChunkToSave[];
  vectors: number[][];
  model: string;
  pageCount: number | null;
}): Promise<boolean> {
  const { agencyId, clientId, documentId, chunks, vectors, model, pageCount } = input;
  if (chunks.length !== vectors.length) throw new Error('Chunk and vector counts differ.');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const lock = await client.query(
      `SELECT 1 FROM "Document"
        WHERE id = $1 AND "agencyId" = $2 AND status = 'PROCESSING' FOR UPDATE`,
      [documentId, agencyId]
    );
    if (lock.rowCount === 0) {
      await client.query('ROLLBACK');
      return false;
    }

    await client.query(`DELETE FROM "DocumentChunk" WHERE "documentId" = $1 AND "agencyId" = $2`, [
      documentId,
      agencyId,
    ]);

    await client.query(
      `INSERT INTO "DocumentChunk"
         ("agencyId", "clientId", "documentId", "chunkIndex", content, "tokenCount", embedding, "embeddingModel")
       SELECT $1::text, $2::text, $3::text, t.idx, t.content, t.tokens, t.emb::vector, $4::text
         FROM unnest($5::int[], $6::text[], $7::int[], $8::text[]) AS t(idx, content, tokens, emb)`,
      [
        agencyId,
        clientId,
        documentId,
        model,
        chunks.map((chunk) => chunk.index),
        chunks.map((chunk) => chunk.content),
        chunks.map((chunk) => chunk.tokenCount),
        vectors.map((vector) => `[${vector.join(',')}]`),
      ]
    );

    await client.query(
      `UPDATE "Document"
          SET status = 'READY', "pageCount" = $3::int, "lastIndexedAt" = now(),
              "errorCode" = NULL, "errorMessage" = NULL, "updatedAt" = now()
        WHERE id = $1 AND "agencyId" = $2`,
      [documentId, agencyId, pageCount]
    );

    await client.query('COMMIT');
    return true;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[indexer] transaction rollback failed', rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function markDocumentFailed(
  agencyId: string,
  documentId: string,
  code: string,
  message: string
): Promise<void> {
  await pool.query(
    `UPDATE "Document"
        SET status = 'FAILED', "errorCode" = $3, "errorMessage" = $4, "updatedAt" = now()
      WHERE id = $2 AND "agencyId" = $1 AND status = 'PROCESSING'`,
    [agencyId, documentId, code.slice(0, 40), message.slice(0, 300)]
  );
}

export async function deleteChunksForDocument(agencyId: string, documentId: string): Promise<void> {
  await pool.query(`DELETE FROM "DocumentChunk" WHERE "agencyId" = $1 AND "documentId" = $2`, [
    agencyId,
    documentId,
  ]);
}

export interface SearchHit {
  id: string;
  documentId: string;
  fileName: string;
  category: string | null;
  clientId: string;
  chunkIndex: number;
  content: string;
  score: number;
}

export async function searchChunks(
  agencyId: string,
  clientId: string | null,
  queryVector: number[],
  limit: number
): Promise<SearchHit[]> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL hnsw.iterative_scan = 'relaxed_order'`);
    const { rows } = await client.query<SearchHit>(
      `SELECT * FROM (
         SELECT c.id, c."documentId", d."fileName", d.category, c."clientId", c."chunkIndex", c.content,
                1 - (c.embedding <=> $3::vector) AS score
           FROM "DocumentChunk" c
           JOIN "Document" d ON d.id = c."documentId" AND d."agencyId" = c."agencyId"
          WHERE c."agencyId" = $1
            AND d.status = 'READY'
            AND c.embedding IS NOT NULL
            AND ($2::text IS NULL OR c."clientId" = $2::text)
          ORDER BY c.embedding <=> $3::vector
          LIMIT $4
       ) hits
       ORDER BY score DESC`,
      [agencyId, clientId, `[${queryVector.join(',')}]`, limit]
    );
    await client.query('COMMIT');
    return rows;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[documents] search transaction rollback failed', rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}
