import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function startServer() {
  try {
    await connectDB();
    console.log(
      `[DB] Connected (${env.useInMemoryDb ? 'in-memory MongoDB' : 'MongoDB URI'})`
    );

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(
        `[API] SyncTask AI backend running on http://localhost:${env.port} (AI mode: ${
          env.aiApiKey ? 'live' : 'mock'
        })`
      );
    });

    const shutdown = async (signal) => {
      console.log(`[API] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[API] Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
