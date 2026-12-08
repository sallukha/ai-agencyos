import { generateText, TEXT_MODEL } from '../dist/integrations/gemini/generate.js';

try {
  const r = await generateText({
    system: 'You are a concise marketing copywriter.',
    prompt: 'Write one friendly sentence announcing a new SEO audit service for small businesses.',
    maxOutputTokens: 1024,
  });
  console.log('model        :', TEXT_MODEL);
  console.log('input tokens :', r.inputTokens);
  console.log('output tokens:', r.outputTokens);
  console.log('truncated    :', r.truncated);
  console.log('--- text ---');
  console.log(r.text);
} catch (e) {
  console.log('ERROR', e.code ?? '', '-', e.message);
}
process.exit(0);