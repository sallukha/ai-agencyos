const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta';

export const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'gemini-embedding-2';
export const EMBEDDING_DIMENSIONS = 768;

const BATCH_SIZE = 50;
const MAX_RETRIES = 3;
const TIMEOUT_MS = 30_000;

export type EmbeddingErrorCode = 'NOT_CONFIGURED' | 'API_FAILED' | 'BAD_RESPONSE';

export class EmbeddingError extends Error {
  code: EmbeddingErrorCode;

  constructor(code: EmbeddingErrorCode, message: string) {
    super(message);
    this.name = 'EmbeddingError';
    this.code = code;
  }
}

function apiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new EmbeddingError('NOT_CONFIGURED', 'Embedding service is not configured.');
  }
  return key;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function embedBatch(texts: string[]): Promise<number[][]> {
  const key = apiKey();
  const url = `${API_ROOT}/models/${EMBEDDING_MODEL}:batchEmbedContents`;
  const body = JSON.stringify({
    requests: texts.map((text) => ({
      model: `models/${EMBEDDING_MODEL}`,
      content: { parts: [{ text }] },
      outputDimensionality: EMBEDDING_DIMENSIONS,
    })),
  });

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    let response: Response | null = null;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      response = null;
    }

    if (response?.ok) {
      let json: { embeddings?: { values?: number[] }[] };
      try {
        json = await response.json() as { embeddings?: { values?: number[] }[] };
      } catch {
        throw new EmbeddingError('BAD_RESPONSE', 'Embedding service returned invalid JSON.');
      }

      const rows = json.embeddings;
      if (!Array.isArray(rows) || rows.length !== texts.length) {
        throw new EmbeddingError('BAD_RESPONSE', 'Embedding service returned an unexpected response.');
      }
      return rows.map((row) => {
        const values = row.values;
        if (
          !Array.isArray(values) ||
          values.length !== EMBEDDING_DIMENSIONS ||
          !values.every((value) => typeof value === 'number' && Number.isFinite(value))
        ) {
          throw new EmbeddingError('BAD_RESPONSE', 'Embedding service returned an invalid vector.');
        }
        return values;
      });
    }

    const retryable = !response || response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) {
      throw new EmbeddingError(
        'API_FAILED',
        `Embedding request failed${response ? ` (status ${response.status})` : ''}.`,
      );
    }
    await sleep(1000 * 2 ** attempt);
  }

  throw new EmbeddingError('API_FAILED', 'Embedding request failed.');
}

async function embedAll(texts: string[]): Promise<number[][]> {
  const output: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    output.push(...await embedBatch(texts.slice(i, i + BATCH_SIZE)));
  }
  return output;
}

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

export function embedDocumentChunks(chunks: string[], title?: string): Promise<number[][]> {
  const normalizedTitle = oneLine(title ?? '') || 'none';
  return embedAll(chunks.map((chunk) => `title: ${normalizedTitle} | text: ${chunk}`));
}

export async function embedQuery(query: string): Promise<number[]> {
  const [vector] = await embedAll([`task: search result | query: ${oneLine(query)}`]);
  return vector;
}
