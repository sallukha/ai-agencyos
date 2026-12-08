export interface TextChunk {
  index: number;
  content: string;
  tokenCount: number;
}

const TARGET_CHARS = 1000;
const OVERLAP_CHARS = 150;

// Lambe paragraph ko sentences ke hisaab se todo
function splitLong(paragraph: string, target: number): string[] {
  const out: string[] = [];
  let current = '';
  for (const sentence of paragraph.split(/(?<=[.!?])\s+/)) {
    if (sentence.length > target) {
      if (current) {
        out.push(current);
        current = '';
      }
      for (let i = 0; i < sentence.length; i += target) {
        out.push(sentence.slice(i, i + target));
      }
      continue;
    }
    if (current && current.length + 1 + sentence.length > target) {
      out.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) out.push(current);
  return out;
}

// Pichle tukde ka aakhri hissa, shabd ki shuruaat se
function overlapTail(text: string, overlap: number): string {
  if (overlap <= 0 || text.length <= overlap) return '';
  const tail = text.slice(-overlap);
  const space = tail.indexOf(' ');
  return space >= 0 ? tail.slice(space + 1) : tail;
}

export function chunkText(
  text: string,
  target: number = TARGET_CHARS,
  overlap: number = OVERLAP_CHARS
): TextChunk[] {
  const pieces: string[] = [];
  for (const para of text.split(/\n{2,}/)) {
    const p = para.trim();
    if (!p) continue;
    if (p.length <= target) pieces.push(p);
    else pieces.push(...splitLong(p, target));
  }

  const contents: string[] = [];
  let current = '';
  for (const piece of pieces) {
    if (!current) {
      current = piece;
    } else if (current.length + 2 + piece.length <= target) {
      current = `${current}\n\n${piece}`;
    } else {
      contents.push(current);
      const tail = overlapTail(current, overlap);
      current = tail ? `${tail}\n\n${piece}` : piece;
    }
  }
  if (current) contents.push(current);

  return contents.map((content, index) => ({
    index,
    content,
    // Mota andaza: 4 characters ~ 1 token
    tokenCount: Math.ceil(content.length / 4),
  }));
}