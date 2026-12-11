import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PRIVATE_STORAGE_ROOT = env.privateStorageDir
  ? path.resolve(env.privateStorageDir)
  : process.env.VERCEL
  ? path.join(os.tmpdir(), 'trustvault-uploads')
  : path.resolve(__dirname, '..', 'uploads', 'private');

const SAFE_STORED_NAME_REGEX = /^[a-f0-9]{48}\.[a-z0-9]{2,5}$/;

async function ensurePrivateStorageRoot() {
  await fs.promises.mkdir(PRIVATE_STORAGE_ROOT, { recursive: true });
}

/**
 * Resolves a stored file key strictly within PRIVATE_STORAGE_ROOT.
 * Blocks any path traversal attempts or unexpected filenames.
 */
export function resolveSafeStoragePath(storageKeyOrName) {
  if (
    typeof storageKeyOrName !== 'string' ||
    !SAFE_STORED_NAME_REGEX.test(storageKeyOrName)
  ) {
    throw new ApiError(400, 'Invalid internal storage key.');
  }

  const resolved = path.resolve(PRIVATE_STORAGE_ROOT, storageKeyOrName);
  if (!resolved.startsWith(`${PRIVATE_STORAGE_ROOT}${path.sep}`)) {
    throw new ApiError(403, 'Access outside private storage root is forbidden.');
  }

  return resolved;
}

/**
 * Saves a validated file buffer into private local storage (or future object storage driver).
 */
export async function savePrivateFile({ buffer, extension }) {
  if (env.storageDriver !== 'local') {
    throw new ApiError(
      500,
      `Storage driver "${env.storageDriver}" is not enabled in this environment.`
    );
  }

  await ensurePrivateStorageRoot();

  const normalizedExt = String(extension || '')
    .toLowerCase()
    .replace(/^\./, '');
  const storedName = `${crypto.randomBytes(24).toString('hex')}.${normalizedExt}`;
  const destinationPath = resolveSafeStoragePath(storedName);

  await fs.promises.writeFile(destinationPath, buffer, { flag: 'wx' });

  return {
    storedName,
    storagePath: storedName,
    storageDriver: env.storageDriver,
  };
}

/**
 * Opens a read stream for an owned document using trusted database storage metadata.
 */
export async function openPrivateReadStream({ storagePath, storedName }) {
  const key = storedName || storagePath;
  const fullPath = resolveSafeStoragePath(key);

  let stat;
  try {
    stat = await fs.promises.stat(fullPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new ApiError(404, 'Stored document file could not be found.');
    }
    throw err;
  }

  if (!stat.isFile()) {
    throw new ApiError(404, 'Stored document resource is unavailable.');
  }

  return {
    fullPath,
    size: stat.size,
    stream: fs.createReadStream(fullPath),
  };
}

/**
 * Safely deletes a stored file from PRIVATE_STORAGE_ROOT.
 */
export async function deletePrivateFile({ storagePath, storedName }) {
  const key = storedName || storagePath;
  const fullPath = resolveSafeStoragePath(key);

  try {
    await fs.promises.unlink(fullPath);
    return { deleted: true, alreadyMissing: false };
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { deleted: true, alreadyMissing: true };
    }
    throw err;
  }
}

/**
 * Retries physical cleanup for soft-deleted documents whose file unlink previously failed.
 */
export async function reconcilePendingDeletions(DocumentModel) {
  const pendingDocs = await DocumentModel.find({
    status: 'deleted',
    pendingStorageCleanup: true,
  }).select('+storagePath +storedName');

  const results = [];
  for (const doc of pendingDocs) {
    try {
      await deletePrivateFile({
        storagePath: doc.storagePath,
        storedName: doc.storedName,
      });
      doc.pendingStorageCleanup = false;
      doc.storageCleanupError = null;
      await doc.save();
      results.push({ id: doc._id.toString(), cleaned: true });
    } catch (err) {
      doc.storageCleanupError = err.message;
      await doc.save();
      results.push({ id: doc._id.toString(), cleaned: false, error: err.message });
    }
  }
  return results;
}
