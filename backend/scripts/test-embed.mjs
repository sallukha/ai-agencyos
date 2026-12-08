import 'dotenv/config';
import { embedDocumentChunks, embedQuery, EMBEDDING_MODEL } from '../dist/integrations/gemini/embeddings.js';

const cos = (a, b) => {
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; }
  return d / Math.sqrt(na * nb);
};

try {
  const docs = [
    'We are a digital marketing agency offering SEO, social media and content writing services.',
    'Chocolate cake recipe: mix flour, cocoa, sugar and eggs, then bake for 35 minutes.',
  ];
  const vectors = await embedDocumentChunks(docs, 'test');
  const query = await embedQuery('What marketing services do you offer?');

  console.log('model     :', EMBEDDING_MODEL);
  console.log('dimensions:', query.length);
  const relevantScore = cos(query, vectors[0]);
  const unrelatedScore = cos(query, vectors[1]);
  console.log('query vs marketing doc:', relevantScore.toFixed(3));
  console.log('query vs cake doc     :', unrelatedScore.toFixed(3));
  const passed = relevantScore > unrelatedScore;
  console.log(passed ? 'PASS: relevant doc scores higher' : 'FAIL');
  if (!passed) process.exitCode = 1;
} catch (error) {
  console.error('ERROR', error.code ?? '', '-', error.message);
  process.exitCode = 1;
}
