import 'dotenv/config';
import { embedQuery } from '../dist/integrations/gemini/embeddings.js';
import { searchChunks } from '../dist/modules/documents/documents.indexing.model.js';

const [agencyId, query, clientId] = process.argv.slice(2);
if (!agencyId || !query) {
  console.log('Usage: node scripts/test-search.mjs <agencyId> "<question>" [clientId]');
  process.exit(1);
}

try {
  const vector = await embedQuery(query);
  const hits = await searchChunks(agencyId, clientId || null, vector, 3);
  console.log(`query: ${query}  ->  ${hits.length} result(s)`);
  for (const hit of hits) {
    console.log(`${hit.score.toFixed(3)}  ${hit.fileName} #${hit.chunkIndex}  | ${hit.content.slice(0, 90).replace(/\n/g, ' ')}`);
  }
  process.exit(0);
} catch (error) {
  console.error('Search test failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
