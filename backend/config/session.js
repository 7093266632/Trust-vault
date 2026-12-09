import MongoStore from 'connect-mongo';
import session from 'express-session';
import mongoose from 'mongoose';
import { env, isSessionSecretConfigured } from './env.js';

export const SESSION_COOKIE_NAME = 'trustvault.sid';

export function getSessionCookieOptions() {
  const isProduction = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: env.cookieSameSite || (isProduction ? 'none' : 'lax'),
    maxAge: env.sessionMaxAgeMs,
    path: '/',
  };
}

export function getClearCookieOptions() {
  const { maxAge: _maxAge, ...clearOptions } = getSessionCookieOptions();
  return clearOptions;
}

export function createSessionMiddleware() {
  const isProduction = env.nodeEnv === 'production';

  if (!env.sessionSecret) {
    throw new Error(
      'SESSION_SECRET is missing. Set a long random secret in backend/.env.'
    );
  }

  if (!isSessionSecretConfigured()) {
    const msg =
      'SESSION_SECRET is using a placeholder or is shorter than 32 characters.';
    if (isProduction) {
      throw new Error(msg);
    }
    console.warn(`[Security] ${msg} Replace it with a strong random secret.`);
  }

  let store;
  if (mongoose.connection.readyState === 1) {
    store = MongoStore.create({
      client: mongoose.connection.getClient(),
      collectionName: 'sessions',
      ttl: Math.max(1, Math.floor(env.sessionMaxAgeMs / 1000)),
      autoRemove: 'native',
    });
  } else {
    if (isProduction) {
      throw new Error(
        'Cannot start in production without an active MongoDB Atlas connection for connect-mongo session storage.'
      );
    }
    console.warn(
      '[Session] MongoDB is not connected; HTTP server will stay online for /api/health, and auth endpoints will return 503 until Atlas connects.'
    );
  }

  return session({
    name: SESSION_COOKIE_NAME,
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    proxy: isProduction,
    cookie: getSessionCookieOptions(),
    ...(store ? { store } : {}),
  });
}
