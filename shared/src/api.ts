import type { AlgorithmId, VisualizerMode } from './dsa.js';

export interface HealthCheckResponse {
  status: 'ok';
  service: string;
  timestamp: string;
  aiConfigured: boolean;
}

export interface AiExplainRequest {
  mode: VisualizerMode;
  algorithm: AlgorithmId;
  stepIndex: number;
  narration: string;
  question?: string;
}

export interface AiExplainResponse {
  explanation: string;
  model: string;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
}
