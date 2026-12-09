import crypto from 'crypto';
import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function ensureCsrfToken(req) {
  if (!req.session) {
    throw new ApiError(500, 'Session middleware must be initialized before CSRF protection');
  }
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
}

export function rotateCsrfToken(req) {
  if (!req.session) {
    throw new ApiError(500, 'Session middleware must be initialized before CSRF protection');
  }
  req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  return req.session.csrfToken;
}

export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const sessionToken = req.session?.csrfToken;
  const submittedToken = req.get('x-csrf-token') || req.body?._csrf;

  if (
    typeof sessionToken !== 'string' ||
    typeof submittedToken !== 'string' ||
    !sessionToken ||
    !submittedToken
  ) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }

  const sessionBuf = Buffer.from(sessionToken, 'utf8');
  const submittedBuf = Buffer.from(submittedToken, 'utf8');

  if (
    sessionBuf.length !== submittedBuf.length ||
    !crypto.timingSafeEqual(sessionBuf, submittedBuf)
  ) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }

  return next();
}
