import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';

export function getHealthReport() {
  const database = getDatabaseStatus();

  return {
    success: true,
    service: 'TrustVault API',
    phase: 'Phase 1 – Foundation',
    timestamp: new Date().toISOString(),
    server: {
      status: 'online',
      environment: env.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      port: env.port,
    },
    database,
  };
}
