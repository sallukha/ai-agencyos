import { generateDraft, ClientNotFoundError } from '../dist/modules/content/content.generate.js';

const [agencyId, userId, clientId, brief, contentType = 'SOCIAL_POST'] = process.argv.slice(2);
if (!agencyId || !userId || !clientId || !brief) {
  console.log('Usage: node scripts/test-generate-draft.mjs <agencyId> <userId> <clientId> "<brief>" [TYPE]');
  process.exit(1);
}

try {
  const r = await generateDraft({ agencyId, userId, clientId, brief, contentType });
  console.log('title        :', r.draft.title);
  console.log('usedKnowledge:', r.usedKnowledge, '| truncated:', r.truncated);
  console.log('tokens       :', r.draft.inputTokens, 'in /', r.draft.outputTokens, 'out');
  console.log('sources      :');
  for (const s of r.draft.sources) console.log(`  ${s.score}  ${s.fileName} #${s.chunkIndex}`);
  console.log('--- body ---');
  console.log(r.draft.body);
} catch (e) {
  console.log('ERROR', e instanceof ClientNotFoundError ? 'CLIENT_NOT_FOUND' : (e.code ?? ''), '-', e.message);
}
process.exit(0);