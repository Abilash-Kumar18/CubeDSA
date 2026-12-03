import { Router } from 'express';
import { postExplainStep } from '../controllers/ai.controller.js';

export const aiRouter = Router();

aiRouter.post('/explain', postExplainStep);
