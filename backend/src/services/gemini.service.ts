import { GoogleGenAI } from '@google/genai';
import type { AiExplainRequest, AiExplainResponse } from '@cubedsa/shared/api';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!env.geminiApiKey || env.geminiApiKey === 'MY_GEMINI_API_KEY') {
    throw new HttpError(
      503,
      'Gemini API key is not configured on the server.',
      'AI_NOT_CONFIGURED'
    );
  }

  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return cachedClient;
}

export function isAiConfigured(): boolean {
  return Boolean(env.geminiApiKey && env.geminiApiKey !== 'MY_GEMINI_API_KEY');
}

export async function explainAlgorithmStep(
  payload: AiExplainRequest
): Promise<AiExplainResponse> {
  const client = getGeminiClient();

  const promptLines = [
    'You are an expert Data Structures & Algorithms tutor inside CubeDSA (a 3D DSA visualizer).',
    `Topic Mode: ${payload.mode}`,
    `Algorithm: ${payload.algorithm}`,
    `Current Step Index: ${payload.stepIndex}`,
    `Step Narration: ${payload.narration}`,
  ];

  if (payload.question?.trim()) {
    promptLines.push(`Student Question: ${payload.question.trim()}`);
  } else {
    promptLines.push(
      'Explain concisely why this step happens, what invariant is maintained, and what happens next.'
    );
  }

  const response = await client.models.generateContent({
    model: env.geminiModel,
    contents: promptLines.join('\n'),
  });

  return {
    explanation: response.text ?? 'No explanation was generated.',
    model: env.geminiModel,
  };
}
