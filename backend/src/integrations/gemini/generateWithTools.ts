import { TEXT_MODEL } from './generate.js';

export class AgentModelError extends Error {
  code: 'NOT_CONFIGURED' | 'API_FAILED' | 'BLOCKED' | 'BAD_RESPONSE';
  constructor(code: AgentModelError['code'], message: string) {
    super(message);
    this.name = 'AgentModelError';
    this.code = code;
  }
}

// Tool ka "menu card": Gemini isi se jaanta hai ki kaunsa tool kya karta hai
export type ToolParam = {
  type: 'string' | 'number' | 'integer' | 'boolean';
  description: string;
  enum?: string[];
};
export type ToolDeclaration = {
  name: string;
  description: string;
  parameters?: { properties: Record<string, ToolParam>; required?: string[] };
};

export type ModelPart = Record<string, unknown>;
export type ModelContent = { role: 'user' | 'model'; parts: ModelPart[] };
export type ToolCall = { name: string; args: Record<string, unknown> };

export type StepResult = {
  modelContent: ModelContent;
  text: string;
  toolCalls: ToolCall[];
  inputTokens: number;
  outputTokens: number;
  finishReason: string | null;
};

type GeminiResponse = {
  candidates?: {
    content?: { parts?: ModelPart[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
};

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT_MS = 60_000;
const MAX_ATTEMPTS = 3;

export const userText = (text: string): ModelContent => ({ role: 'user', parts: [{ text }] });

// Tool ke results Gemini ko wapas bhejne ka format
export const toolResponses = (
  results: Array<{ name: string; response: Record<string, unknown> }>,
): ModelContent => ({
  role: 'user',
  parts: results.map((result) => ({ functionResponse: { name: result.name, response: result.response } })),
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function toApiTool(tool: ToolDeclaration) {
  const props = tool.parameters?.properties ?? {};
  const names = Object.keys(props);
  const declaration: Record<string, unknown> = { name: tool.name, description: tool.description };
  // Bina arguments wale tool mein "parameters" bhejna hi nahi hota
  if (names.length > 0) {
    declaration.parameters = {
      type: 'OBJECT',
      properties: Object.fromEntries(
        names.map((name) => {
          const param = props[name];
          return [
            name,
            {
              type: param.type.toUpperCase(),
              description: param.description,
              ...(param.enum && { enum: param.enum }),
            },
          ];
        }),
      ),
      required: tool.parameters?.required ?? [],
    };
  }
  return declaration;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseToolCalls(parts: ModelPart[]): ToolCall[] {
  const calls: ToolCall[] = [];
  for (const part of parts) {
    const functionCall = part.functionCall;
    if (functionCall === undefined) continue;
    if (!isRecord(functionCall) || typeof functionCall.name !== 'string') {
      throw new AgentModelError('BAD_RESPONSE', 'The AI service returned an invalid tool call.');
    }
    const args = functionCall.args ?? {};
    if (!isRecord(args)) {
      throw new AgentModelError('BAD_RESPONSE', 'The AI service returned invalid tool arguments.');
    }
    calls.push({ name: functionCall.name, args });
  }
  return calls;
}

export async function generateStep(options: {
  system: string;
  contents: ModelContent[];
  tools: ToolDeclaration[];
  temperature?: number;
  maxOutputTokens?: number;
  model?: string;
  signal?: AbortSignal;
}): Promise<StepResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AgentModelError('NOT_CONFIGURED', 'GEMINI_API_KEY is not set.');

  const model = options.model ?? TEXT_MODEL;
  const body = {
    systemInstruction: { parts: [{ text: options.system }] },
    contents: options.contents,
    ...(options.tools.length > 0 && {
      tools: [{ functionDeclarations: options.tools.map(toApiTool) }],
      toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
    }),
    generationConfig: {
      temperature: options.temperature ?? 0.7,
      maxOutputTokens: options.maxOutputTokens ?? 4096,
    },
  };

  let json: GeminiResponse | null = null;
  let lastError = 'Unknown error';
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(`${API_BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
        signal: options.signal
          ? AbortSignal.any([AbortSignal.timeout(TIMEOUT_MS), options.signal])
          : AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) {
        json = (await res.json()) as GeminiResponse;
        break;
      }
      lastError = `Gemini returned status ${res.status}.`;
      // 429 aur 5xx dobara try karne layak hain, baaki errors nahi
      if (res.status !== 429 && res.status < 500) throw new AgentModelError('API_FAILED', lastError);
    } catch (error) {
      if (error instanceof AgentModelError) throw error;
      if (options.signal?.aborted) throw error;
      lastError = error instanceof Error ? error.message : 'Request failed';
    }
    if (attempt < MAX_ATTEMPTS - 1) await sleep(1000 * 2 ** attempt);
  }
  if (!json) throw new AgentModelError('API_FAILED', lastError);

  if (json.promptFeedback?.blockReason) {
    throw new AgentModelError('BLOCKED', `Request blocked: ${json.promptFeedback.blockReason}`);
  }
  const candidate = json.candidates?.[0];
  const parts: ModelPart[] = candidate?.content?.parts ?? [];
  if (!candidate || parts.length === 0) {
    const reason = candidate?.finishReason ?? 'no candidate';
    throw new AgentModelError(reason === 'STOP' ? 'BAD_RESPONSE' : 'BLOCKED', `Model returned nothing (${reason}).`);
  }

  const text = parts
    .flatMap((part) => (typeof part.text === 'string' && part.thought !== true ? [part.text] : []))
    .join('')
    .trim();
  const toolCalls = parseToolCalls(parts);
  const usage = json.usageMetadata ?? {};
  return {
    modelContent: { role: 'model', parts },
    text,
    toolCalls,
    inputTokens: usage.promptTokenCount ?? 0,
    // Thinking tokens ka bill bhi output jaisa hota hai, isliye jodte hain
    outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
    finishReason: candidate.finishReason ?? null,
  };
}
