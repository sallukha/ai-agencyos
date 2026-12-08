import path from 'node:path';
import mammoth from 'mammoth';
import { extractText as extractPdfText, getDocumentProxy } from 'unpdf';

// Itne se zyada text hone par kaat dete hain (bahut bade documents embedding mehengi kar dete)
export const MAX_TEXT_CHARS = 500_000;

export type ExtractErrorCode = 'UNSUPPORTED' | 'NO_TEXT' | 'PARSE_FAILED';

export class ExtractError extends Error {
  code: ExtractErrorCode;
  constructor(code: ExtractErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export interface Extracted {
  text: string;
  pageCount: number | null;
  truncated: boolean;
}

// Kachra saaf karo: BOM, NUL bytes, line endings, bahut saari khaali lines
function clean(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/\0/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractFromBuffer(buffer: Buffer, fileName: string): Promise<Extracted> {
  const ext = path.extname(fileName).slice(1).toLowerCase();
  let raw = '';
  let pageCount: number | null = null;

  try {
    if (ext === 'pdf') {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const result = await extractPdfText(pdf, { mergePages: true });
      raw = result.text;
      pageCount = result.totalPages;
    } else if (ext === 'docx') {
      const result = await mammoth.extractRawText({ buffer });
      raw = result.value;
    } else if (ext === 'txt' || ext === 'csv') {
      raw = buffer.toString('utf8');
    } else {
      throw new ExtractError('UNSUPPORTED', 'This file type cannot be processed.');
    }
  } catch (err) {
    if (err instanceof ExtractError) throw err;
    // Library ka andar ka error user ko mat dikhao
    throw new ExtractError('PARSE_FAILED', 'The file could not be read. It may be corrupted.');
  }

  let text = clean(raw);
  if (!text) {
    throw new ExtractError(
      'NO_TEXT',
      'No readable text was found. Scanned or image-only files are not supported yet.'
    );
  }

  const truncated = text.length > MAX_TEXT_CHARS;
  if (truncated) text = text.slice(0, MAX_TEXT_CHARS);

  return { text, pageCount, truncated };
}