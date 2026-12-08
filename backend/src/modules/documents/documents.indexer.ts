import { readFileStream } from '../../integrations/storage/local.storage.js';
import {
  EMBEDDING_MODEL,
  EmbeddingError,
  embedDocumentChunks,
} from '../../integrations/gemini/embeddings.js';
import { chunkText } from './documents.chunk.js';
import { ExtractError, extractFromBuffer } from './documents.extract.js';
import {
  claimDocumentForIndexing,
  markDocumentFailed,
  saveChunksAndFinish,
} from './documents.indexing.model.js';

async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const parts: Buffer[] = [];
  for await (const part of stream) {
    parts.push(Buffer.isBuffer(part) ? part : Buffer.from(part));
  }
  return Buffer.concat(parts);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function indexDocument(agencyId: string, documentId: string): Promise<void> {
  let doc;
  try {
    doc = await claimDocumentForIndexing(agencyId, documentId);
  } catch (error) {
    console.error('[indexer] could not claim document', documentId, errorMessage(error));
    return;
  }
  if (!doc) return;

  try {
    const buffer = await streamToBuffer(readFileStream(doc.storageKey));
    const { text, pageCount } = await extractFromBuffer(buffer, doc.fileName);
    const chunks = chunkText(text);
    if (chunks.length === 0) {
      throw new ExtractError('NO_TEXT', 'No readable text was found in this file.');
    }
    const vectors = await embedDocumentChunks(
      chunks.map((chunk) => chunk.content),
      doc.fileName
    );
    await saveChunksAndFinish({
      agencyId,
      clientId: doc.clientId,
      documentId: doc.id,
      chunks,
      vectors,
      model: EMBEDDING_MODEL,
      pageCount,
    });
  } catch (error) {
    let code = 'INDEXING_FAILED';
    let message = 'Indexing failed. Please try again.';

    if (error instanceof ExtractError) {
      code = error.code;
      message = error.message;
    } else if (error instanceof EmbeddingError) {
      code = error.code;
      message =
        error.code === 'NOT_CONFIGURED'
          ? 'AI indexing is not configured yet.'
          : 'The AI service is unavailable. Please try again later.';
    } else {
      console.error('[indexer] unexpected error for document', doc.id, errorMessage(error));
    }

    try {
      await markDocumentFailed(agencyId, doc.id, code, message);
    } catch (failureError) {
      console.error('[indexer] could not mark document failed', doc.id, errorMessage(failureError));
    }
  }
}

const MAX_PARALLEL = 2;
const queue: Array<() => Promise<void>> = [];
let running = 0;

function pump() {
  while (running < MAX_PARALLEL && queue.length > 0) {
    const job = queue.shift()!;
    running++;
    void job()
      .catch((error: unknown) => {
        console.error('[indexer] queued job failed', errorMessage(error));
      })
      .finally(() => {
        running--;
        pump();
      });
  }
}

export function enqueueIndexing(agencyId: string, documentId: string): void {
  queue.push(() => indexDocument(agencyId, documentId));
  pump();
}
