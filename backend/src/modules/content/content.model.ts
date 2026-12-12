import { pool } from '../../database/pool.js';

export type ContentType =
  | 'BLOG_POST'
  | 'BLOG_OUTLINE'
  | 'META_TAGS'
  | 'SOCIAL_POST'
  | 'WEBSITE_COPY'
  | 'PRODUCT_DESCRIPTION'
  | 'CONTENT_BRIEF'
  | 'EMAIL'
  | 'AD_COPY'
  | 'SEO_BRIEF'
  | 'OTHER';

export interface DraftSource {
  documentId: string;
  fileName: string;
  chunkIndex: number;
  score: number;
  excerpt: string;
}

export interface DraftMeta {
  seoTitle?: string;
  seoDescription?: string;
  targetKeyword?: string;
  audience?: string;
  language?: string;
  length?: string;
  brandVoice?: string;
}

export interface FactIssue {
  claim: string;
  problem: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface DraftFactCheck {
  status: 'CLEAN' | 'NEEDS_REVIEW';
  issues: FactIssue[];
  checkedAt: string;
  model: string;
}

export interface DraftRecord {
  id: string;
  clientId: string;
  createdByUserId: string;
  title: string;
  contentType: ContentType;
  prompt: string;
  body: string;
  status: string;
  sources: DraftSource[];
  meta: DraftMeta;
  factCheck: DraftFactCheck | null;
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const COLUMNS = `id, "clientId", "createdByUserId", title, "contentType", prompt, body, status, sources, meta, "factCheck",
  model, "inputTokens", "outputTokens", version, "createdAt", "updatedAt"`;

export interface ClientContext {
  name: string;
  industry: string | null;
  description: string | null;
  brandVoice: string | null;
  services: unknown;
  targetAudience: string | null;
  location: string | null;
}

// Archived ya doosri agency ka client: null
export async function getClientContext(agencyId: string, clientId: string): Promise<ClientContext | null> {
  const { rows } = await pool.query<ClientContext>(
    `SELECT name, industry, description, "brandVoice", services, "targetAudience", location
       FROM "Client"
      WHERE id = $2 AND "agencyId" = $1 AND status <> 'ARCHIVED'`,
    [agencyId, clientId]
  );
  return rows[0] ?? null;
}

export async function createDraft(
  agencyId: string,
  userId: string,
  data: {
    clientId: string;
    title: string;
    contentType: ContentType;
    prompt: string;
    body: string;
    sources: DraftSource[];
    meta: DraftMeta;
    model: string;
    inputTokens: number;
    outputTokens: number;
  }
): Promise<DraftRecord> {
  const { rows } = await pool.query<DraftRecord>(
    `INSERT INTO "ContentDraft"
       ("agencyId", "clientId", "createdByUserId", title, "contentType", prompt, body, sources, meta,
        model, "inputTokens", "outputTokens")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11, $12)
     RETURNING ${COLUMNS}`,
    [
      agencyId,
      data.clientId,
      userId,
      data.title,
      data.contentType,
      data.prompt,
      data.body,
      JSON.stringify(data.sources),
      JSON.stringify(data.meta),
      data.model,
      data.inputTokens,
      data.outputTokens,
    ]
  );
  return rows[0];
}

export async function listDrafts(agencyId: string, clientId: string | null): Promise<DraftRecord[]> {
  const { rows } = await pool.query<DraftRecord>(
    `SELECT ${COLUMNS} FROM "ContentDraft"
      WHERE "agencyId" = $1 AND ($2::text IS NULL OR "clientId" = $2::text) AND status <> 'ARCHIVED'
      ORDER BY "createdAt" DESC
      LIMIT 100`,
    [agencyId, clientId]
  );
  return rows;
}

export async function findDraft(agencyId: string, draftId: string): Promise<DraftRecord | null> {
  const { rows } = await pool.query<DraftRecord>(
    `SELECT ${COLUMNS} FROM "ContentDraft"
      WHERE "agencyId" = $1 AND id = $2 AND status <> 'ARCHIVED'`,
    [agencyId, draftId]
  );
  return rows[0] ?? null;
}

// Sirf DRAFT status wale edit hote hain. meta purane meta mein merge hota hai.
export async function updateDraft(
  agencyId: string,
  draftId: string,
  patch: { title?: string; body?: string; meta?: DraftMeta }
): Promise<DraftRecord | null> {
  const { rows } = await pool.query<DraftRecord>(
    `UPDATE "ContentDraft"
        SET title = COALESCE($3::text, title),
            body = COALESCE($4::text, body),
            meta = meta || COALESCE($5::jsonb, '{}'::jsonb),
            version = version + 1,
            "updatedAt" = now()
      WHERE id = $2 AND "agencyId" = $1 AND status = 'DRAFT'
      RETURNING ${COLUMNS}`,
    [
      agencyId,
      draftId,
      patch.title ?? null,
      patch.body ?? null,
      patch.meta ? JSON.stringify(patch.meta) : null,
    ]
  );
  return rows[0] ?? null;
}

export async function archiveDraft(agencyId: string, draftId: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE "ContentDraft"
        SET status = 'ARCHIVED', "archivedAt" = now(), "updatedAt" = now()
    WHERE id = $2 AND "agencyId" = $1 AND status IN ('DRAFT', 'REJECTED')`,
    [agencyId, draftId]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function setDraftFactCheck(
  agencyId: string,
  draftId: string,
  factCheck: DraftFactCheck
): Promise<DraftRecord | null> {
  const { rows } = await pool.query<DraftRecord>(
    `UPDATE "ContentDraft" SET "factCheck" = $3::jsonb
      WHERE id = $2 AND "agencyId" = $1
      RETURNING ${COLUMNS}`,
    [agencyId, draftId, JSON.stringify(factCheck)]
  );
  return rows[0] ?? null;
}