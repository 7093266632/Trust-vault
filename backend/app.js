import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { createSessionMiddleware } from './config/session.js';
import { csrfProtection } from './middleware/csrfMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

export function createApp() {
  const app = express();

  if (env.nodeEnv === 'production') {
    app.set('trust proxy', 1);
  }

  app.use(helmet());

  const PRODUCTION_FRONTEND_ORIGINS = [
    'https://trust-vault-oi7y.onrender.com',
    'https://trust-vault-4yjf.vercel.app',
    'https://trust-vault-frontend.vercel.app',
    'https://trustvault-frontend.vercel.app',
  ];

  const allowedOrigins = new Set(
    [
      ...env.clientUrls,
      ...PRODUCTION_FRONTEND_ORIGINS,
      ...(env.nodeEnv !== 'production'
        ? ['http://localhost:5173', 'http://127.0.0.1:5173']
        : []),
    ].filter(Boolean)
  );

  const isAllowedOrigin = (origin) => {
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.has(normalized)) {
      return true;
    }
    // Allow Vercel deployments & previews for TrustVault.
    if (/^https:\/\/trust-?vault(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(normalized)) {
      return true;
    }
    return false;
  };

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || isAllowedOrigin(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS origin not allowed: ${origin}`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'TrustVault – Secure Document Sharing Platform API',
      health: '/api/health',
    });
  });

  const sessionMiddleware = createSessionMiddleware();
  app.use(sessionMiddleware);
  app.use('/api', csrfProtection, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
