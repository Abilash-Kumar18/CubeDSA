import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

const server = app.listen(env.port, () => {
  console.info(
    `[CubeDSA Backend] Listening on http://localhost:${env.port} (${env.nodeEnv})`
  );
});

function shutdown(signal: string): void {
  console.info(`[CubeDSA Backend] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
