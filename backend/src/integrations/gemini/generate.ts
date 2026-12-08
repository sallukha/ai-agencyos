const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta';

export const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite';

const MAX_RETRIES = 3;
const TIMEOUT_MS = 60_000;

export type GenerationErrorCode =
  | 'NOT_CONFIGURED'
  | 'API_FAILED'
  | 'BLOCKED'
  | 'EMPTY'
  | 'BAD_RESPONSE';

export class GenerationError extends Error {
  code: GenerationErrorCode;
  constructor(code: GenerationErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export interface GenerateOptions {
  system?: string;
  prompt: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface GenerateResult {
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  // true = jawab beech mein kat gaya (token limit)
  truncated: boolean;
}

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function generateText(options: GenerateOptions): Promise<GenerateResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GenerationError('NOT_CONFIGURED', 'AI generation is not configured.');

  const url = `${API_ROOT}/models/${TEXT_MODEL}:generateContent`;
  const body = JSON.stringify({
    ...(options.system ? { systemInstruction: { parts: [{ text: options.system }] } } : {}),
    contents: [{ role: 'user', parts: [{ text: options.prompt }] }],
    generationConfig: {
      temperature: options.temperature ?? 0.7,
      maxOutputTokens: options.maxOutputTokens ?? 4096,
    },
  });

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    let res: Response | null = null;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      res = null; // network / timeout
    }

    if (res && res.ok) {
      const json = (await res.json()) as GeminiResponse;

      if (json.promptFeedback?.blockReason) {
        throw new GenerationError('BLOCKED', 'The request was blocked by the AI safety filters.');
      }
      const candidate = json.candidates?.[0];
      if (!candidate) throw new GenerationError('BAD_RESPONSE', 'The AI service returned no answer.');

      // "thought" wale parts (model ki sochne ki parat) user ko nahi dikhate
      const text = (candidate.content?.parts ?? [])
        .filter((p) => !p.thought && typeof p.text === 'string')
        .map((p) => p.text as string)
        .join('')
        .trim();

      if (!text) {
        throw new GenerationError(
          candidate.finishReason === 'SAFETY' ? 'BLOCKED' : 'EMPTY',
          'The AI service returned an empty answer.'
        );
      }

      const usage = json.usageMetadata ?? {};
      return {
        text,
        model: TEXT_MODEL,
        inputTokens: usage.promptTokenCount ?? 0,
        outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
        truncated: candidate.finishReason === 'MAX_TOKENS',
      };
    }

    const retryable = !res || res.status === 429 || res.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) {
      // Key ya response body kabhi error mein nahi daalte
      throw new GenerationError(
        'API_FAILED',
        `AI request failed${res ? ` (status ${res.status})` : ''}.`
      );
    }
    await sleep(1000 * 2 ** attempt);
  }

  throw new GenerationError('API_FAILED', 'AI request failed.');
}