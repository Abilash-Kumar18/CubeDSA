import type { NextFunction, Request, Response } from 'express';
import type { AiExplainRequest, AiExplainResponse } from '@cubedsa/shared/api';
import { HttpError } from '../middleware/errorHandler.js';
import { explainAlgorithmStep } from '../services/gemini.service.js';

export async function postExplainStep(
  req: Request<unknown, AiExplainResponse, Partial<AiExplainRequest>>,
  res: Response<AiExplainResponse>,
  next: NextFunction
): Promise<void> {
  try {
    const { mode, algorithm, stepIndex, narration, question } = req.body ?? {};

    if (!mode || !algorithm || typeof stepIndex !== 'number' || !narration) {
      throw new HttpError(
        400,
        'Missing required fields: mode, algorithm, stepIndex (number), and narration are required.',
        'VALIDATION_ERROR'
      );
    }

    const result = await explainAlgorithmStep({
      mode,
      algorithm,
      stepIndex,
      narration,
      question,
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
}
