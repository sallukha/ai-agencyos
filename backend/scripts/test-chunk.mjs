import { readFileSync } from 'node:fs';
import { extractFromBuffer } from '../dist/modules/documents/documents.extract.js';
import { chunkText } from '../dist/modules/documents/documents.chunk.js';

const [filePath, displayName] = process.argv.slice(2);
const { text } = await extractFromBuffer(readFileSync(filePath), displayName);
const chunks = chunkText(text);

console.log('text length:', text.length, '| chunks:', chunks.length);
for (const c of chunks) {
  console.log(`#${c.index}  ${c.content.length} chars  ~${c.tokenCount} tokens  | ${c.content.slice(0, 60).replace(/\n/g, ' ')}...`);
}