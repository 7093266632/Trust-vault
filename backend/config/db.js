import mongoose from 'mongoose';
import { env, isMongoUriConfigured } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastConnectionError = null;

/**
 * Establishes a Mongoose connection to MongoDB Atlas when MONGO_URI is configured.
 * Leaves the HTTP server running if credentials are missing or unreachable in Phase 1
 * so GET /api/health can accurately report database connectivity.
 */
export async function connectDatabase() {
  if (!isMongoUriConfigured()) {
    lastConnectionError =
      'MONGO_URI is not configured yet. Set a valid MongoDB Atlas connection string in backend/.env.';
    console.warn(`[Database] ${lastConnectionError}`);
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    lastConnectionError = null;
    console.log(
      `[Database] Connected to MongoDB (${mongoose.connection.name || 'default'})`
    );
    return true;
  } catch (error) {
    lastConnectionError = error.message;
    console.error(`[Database] Connection failed: ${error.message}`);
    return false;
  }
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    status: READY_STATE_LABELS[readyState] || 'unknown',
    readyState,
    configured: isMongoUriConfigured(),
    databaseName:
      readyState === 1 ? mongoose.connection.name || null : null,
    error: readyState === 1 ? null : lastConnectionError,
  };
}
