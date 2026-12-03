import type {
  AiExplainRequest,
  AiExplainResponse,
  ApiErrorResponse,
  HealthCheckResponse,
} from '@cubedsa/shared/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as ApiErrorResponse;
      if (body?.error) {
        errorMessage = body.error;
      }
    } catch {
      // Fall back to HTTP status error when response body is not JSON.
    }
    throw new Error(errorMessage);
  }

  return (await response.json()) as T;
}

export const apiClient = {
  getHealth(): Promise<HealthCheckResponse> {
    return requestJson<HealthCheckResponse>('/health');
  },

  explainStep(payload: AiExplainRequest): Promise<AiExplainResponse> {
    return requestJson<AiExplainResponse>('/ai/explain', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
