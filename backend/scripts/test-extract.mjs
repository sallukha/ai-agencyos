import { readFileSync } from 'node:fs';
import { extractFromBuffer } from '../dist/modules/documents/documents.extract.js';

const [filePath, displayName] = process.argv.slice(2);
if (!filePath || !displayName) {
  console.log('Usage: node scripts/test-extract.mjs <path> <name.ext>');
  process.exit(1);
}

try {
  const r = await extractFromBuffer(readFileSync(filePath), displayName);
  console.log('pageCount :', r.pageCount);
  console.log('characters:', r.text.length);
  console.log('truncated :', r.truncated);
  console.log('--- first 300 chars ---');
  console.log(r.text.slice(0, 300));
} catch (e) {
  console.log('ERROR', e.code, '-', e.message);
}