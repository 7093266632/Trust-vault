import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { connectDatabase } from '../config/db.js';

let cachedApp = null;
let initPromise = null;

async function getInitializedApp() {
  if (cachedApp && mongoose.connection.readyState === 1) {
    return cachedApp;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const connected = await connectDatabase();
      if (!connected) {
        throw new Error('MongoDB Atlas connection failed during serverless initialization.');
      }
      cachedApp = createApp();
      return cachedApp;
    })().finally(() => {
      initPromise = null;
    });
  }

  return initPromise;
}

export default async function handler(req, res) {
  try {
    const app = await getInitializedApp();
    return app(req, res);
  } catch (error) {
    console.error('[Vercel Serverless]', error);
    return res.status(500).json({
      success: false,
      error: {
        message: 'Server initialization failed. Check MongoDB Atlas and environment variables.',
        statusCode: 500,
      },
    });
  }
}
