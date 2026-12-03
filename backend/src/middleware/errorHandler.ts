import type { NextFunction, Request, Response } from 'express';
import type { ApiErrorResponse } from '@cubedsa/shared/api';
import { env } from '../config/env.js';

export class HttpError extends Error {
  public readonly statusCode: number;
  public readonly code?: string;

  constructor(statusCode: number, message: string, code?: string) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction
): void {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  const message =
    err instanceof Error ? err.message : 'An unexpected internal server error occurred.';

  if (env.nodeEnv !== 'test') {
    console.error('[Error]', err);
  }

  res.status(500).json({
    error: env.nodeEnv === 'production' ? 'Internal server error' : message,
    code: 'INTERNAL_ERROR',
  });
}
