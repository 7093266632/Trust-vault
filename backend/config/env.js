import dotenv from 'dotenv';

dotenv.config();

const PLACEHOLDER_URIS = new Set([
  '',
  'your_mongodb_atlas_connection_string',
  'mongodb+srv://<username>:<password>@<cluster>.mongodb.net/trustvault',
]);

const PLACEHOLDER_SECRETS = new Set([
  '',
  'your_secure_random_secret',
  'your_long_random_secret',
]);

function parseClientUrls(raw) {
  return String(raw || 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const nodeEnv = (process.env.NODE_ENV || 'development').trim();
const rawClientUrls = process.env.CLIENT_URL || process.env.FRONTEND_URL;
const clientUrls = parseClientUrls(rawClientUrls);

export const env = {
  nodeEnv,
  port: Number(process.env.PORT) || 5000,
  mongoUri: (process.env.MONGO_URI || process.env.MONGODB_URI || '').trim(),
  clientUrl: clientUrls[0] || 'http://localhost:5173',
  clientUrls,
  sessionSecret: (process.env.SESSION_SECRET || '').trim(),
  passwordResetSecret: (process.env.PASSWORD_RESET_SECRET || '').trim(),
  sessionMaxAgeMs:
    Number(process.env.SESSION_MAX_AGE_MS) || 24 * 60 * 60 * 1000,
  cookieSameSite: (
    process.env.COOKIE_SAME_SITE ||
    (nodeEnv === 'production' ? 'none' : 'lax')
  ).trim(),
  resetTokenTtlMinutes: Number(process.env.RESET_TOKEN_TTL_MINUTES) || 15,
  storageDriver: (process.env.STORAGE_DRIVER || 'local').trim(),
  privateStorageDir: (
    process.env.PRIVATE_STORAGE_DIR ||
    process.env.UPLOAD_DIR ||
    ''
  ).trim(),
  maxUploadBytes:
    Number(process.env.MAX_UPLOAD_BYTES) || 10 * 1024 * 1024,
};

export function isMongoUriConfigured() {
  if (!env.mongoUri || PLACEHOLDER_URIS.has(env.mongoUri)) {
    return false;
  }
  return (
    env.mongoUri.startsWith('mongodb://') ||
    env.mongoUri.startsWith('mongodb+srv://')
  );
}

export function isSessionSecretConfigured() {
  return (
    Boolean(env.sessionSecret) &&
    !PLACEHOLDER_SECRETS.has(env.sessionSecret) &&
    env.sessionSecret.length >= 32
  );
}
