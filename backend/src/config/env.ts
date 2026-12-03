import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../..');

// Load .env.local first (if present), then .env from workspace root
dotenv.config({ path: path.join(rootDir, '.env.local') });
dotenv.config({ path: path.join(rootDir, '.env') });

export interface EnvConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  geminiApiKey: string;
  geminiModel: string;
  appUrl: string;
}

const rawPort = Number(process.env.PORT ?? 4000);

export const env: EnvConfig = {
  nodeEnv:
    process.env.NODE_ENV === 'production'
      ? 'production'
      : process.env.NODE_ENV === 'test'
        ? 'test'
        : 'development',
  port: Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 4000,
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  appUrl: process.env.APP_URL?.trim() || 'http://localhost:3000',
};
