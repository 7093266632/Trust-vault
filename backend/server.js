import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap() {
  const dbConnected = await connectDatabase();
  if (env.nodeEnv === 'production' && !dbConnected) {
    console.error(
      '[Startup] Refusing to start in production without MongoDB Atlas connection.'
    );
    process.exit(1);
  }

  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(
      `[Server] TrustVault API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });

  const shutdown = async (signal) => {
    console.log(`[Server] ${signal} received. Closing HTTP server and DB...`);
    server.close(async () => {
      await mongoose.connection.close().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap();
