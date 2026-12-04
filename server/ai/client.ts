import { GoogleGenAI, type GenerateContentParameters } from '@google/genai';
import { db } from '../db.ts';

export const GEMINI_MODEL = 'gemini-4-hydrogen';

export function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function logAiUsage(params: {
  userId: string;
  serviceName: string;
  model: string;
  promptTokens: number;
  candidatesTokens: number;
  totalTokens: number;
  latencyMs: number;
  success: boolean;
  errorMessage?: string;
}) {
  try {
    db.prepare(
      `INSERT INTO ai_usage_logs (
        id, user_id, service_name, model, prompt_tokens, candidates_tokens,
        total_tokens, latency_ms, success, error_message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      params.userId,
      params.serviceName,
      params.model,
      params.promptTokens,
      params.candidatesTokens,
      params.totalTokens,
      params.latencyMs,
      params.success ? 1 : 0,
      params.errorMessage ?? null,
      new Date().toISOString()
    );
  } catch (err) {
    console.error('[AI Usage Log Error]:', err);
  }
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

export async function callGeminiStructured<T>(options: {
  userId: string;
  serviceName: string;
  contents: string;
  responseSchema: NonNullable<GenerateContentParameters['config']>['responseSchema'];
  systemInstruction?: string;
}): Promise<T> {
  const ai = createGeminiClient();
  const startedAt = Date.now();
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: options.contents,
        config: {
          ...(options.systemInstruction
            ? { systemInstruction: options.systemInstruction }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: options.responseSchema,
        },
      });

      const latencyMs = Date.now() - startedAt;
      const usage = response.usageMetadata;
      logAiUsage({
        userId: options.userId,
        serviceName: options.serviceName,
        model: GEMINI_MODEL,
        promptTokens: usage?.promptTokenCount ?? 0,
        candidatesTokens: usage?.candidatesTokenCount ?? 0,
        totalTokens: usage?.totalTokenCount ?? 0,
        latencyMs,
        success: true,
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error(`Empty JSON response returned by ${options.serviceName}.`);
      }
      return JSON.parse(rawText) as T;
    } catch (err) {
      lastError = err;
      if (attempt < 2 && isRetryableError(err)) {
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
      break;
    }
  }

  logAiUsage({
    userId: options.userId,
    serviceName: options.serviceName,
    model: GEMINI_MODEL,
    promptTokens: 0,
    candidatesTokens: 0,
    totalTokens: 0,
    latencyMs: Date.now() - startedAt,
    success: false,
    errorMessage: lastError instanceof Error ? lastError.message : String(lastError),
  });

  throw lastError;
}

export async function callGeminiSearchGrounded(options: {
  userId: string;
  serviceName: string;
  contents: string;
}): Promise<{
  text: string;
  groundingSources: { title: string; uri: string }[];
}> {
  const ai = createGeminiClient();
  const startedAt = Date.now();

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: options.contents,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const usage = response.usageMetadata;
    logAiUsage({
      userId: options.userId,
      serviceName: options.serviceName,
      model: GEMINI_MODEL,
      promptTokens: usage?.promptTokenCount ?? 0,
      candidatesTokens: usage?.candidatesTokenCount ?? 0,
      totalTokens: usage?.totalTokenCount ?? 0,
      latencyMs: Date.now() - startedAt,
      success: true,
    });

    const rawChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const seen = new Set<string>();
    const groundingSources: { title: string; uri: string }[] = [];

    for (const chunk of rawChunks) {
      const uri = chunk.web?.uri;
      const title = chunk.web?.title;
      if (uri && title && !seen.has(uri)) {
        seen.add(uri);
        groundingSources.push({ title, uri });
      }
    }

    return {
      text: (response.text ?? '').trim(),
      groundingSources,
    };
  } catch (err) {
    logAiUsage({
      userId: options.userId,
      serviceName: options.serviceName,
      model: GEMINI_MODEL,
      promptTokens: 0,
      candidatesTokens: 0,
      totalTokens: 0,
      latencyMs: Date.now() - startedAt,
      success: false,
      errorMessage: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
