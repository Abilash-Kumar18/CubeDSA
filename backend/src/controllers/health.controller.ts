import type { Request, Response } from 'express';
import type { HealthCheckResponse } from '@cubedsa/shared/api';
import { isAiConfigured } from '../services/gemini.service.js';

export function getHealth(_req: Request, res: Response<HealthCheckResponse>): void {
  res.json({
    status: 'ok',
    service: 'cubedsa-backend',
    timestamp: new Date().toISOString(),
    aiConfigured: isAiConfigured(),
  });
}
