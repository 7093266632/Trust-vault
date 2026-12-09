import {
  getClearCookieOptions,
  SESSION_COOKIE_NAME,
} from '../config/session.js';
import {
  ensureCsrfToken,
  rotateCsrfToken,
} from '../middleware/csrfMiddleware.js';
import { logAuditEvent } from '../services/auditService.js';
import User from '../models/User.js';
import {
  authenticateUser,
  createPasswordResetToken,
  registerUser,
  resetUserPassword,
} from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

function regenerateAuthenticatedSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      const csrfToken = rotateCsrfToken(req);
      req.session.save((saveErr) => {
        if (saveErr) return reject(saveErr);
        resolve(csrfToken);
      });
    });
  });
}

function destroySession(req, res) {
  return new Promise((resolve, reject) => {
    if (!req.session) {
      res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
      return resolve();
    }
    req.session.destroy((err) => {
      res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
      if (err) return reject(err);
      resolve();
    });
  });
}

export const getCsrfToken = asyncHandler(async (req, res) => {
  const csrfToken = ensureCsrfToken(req);
  await saveSession(req);
  res.status(200).json({
    success: true,
    csrfToken,
  });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const user = await registerUser({
    name,
    email,
    password,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  const csrfToken = await regenerateAuthenticatedSession(
    req,
    user._id.toString()
  );

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    user: user.toSafeObject(),
    csrfToken,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await authenticateUser({
    email,
    password,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  const csrfToken = await regenerateAuthenticatedSession(
    req,
    user._id.toString()
  );

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    user: user.toSafeObject(),
    csrfToken,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const actorId = req.session?.userId || null;
  let actorEmail = null;
  if (actorId) {
    const actorDoc = await User.findById(actorId).select('email').lean();
    actorEmail = actorDoc?.email || null;
  }

  await destroySession(req, res);

  if (actorId) {
    await logAuditEvent({
      actorUserId: actorId,
      actorEmail,
      action: 'USER_LOGOUT',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: {},
    });
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const csrfToken = ensureCsrfToken(req);
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
    csrfToken,
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const result = await createPasswordResetToken({
    email,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  res.status(200).json({
    success: true,
    message:
      'If an account with that email exists, password reset instructions have been sent.',
    ...(result.devResetPreview ? { devResetPreview: result.devResetPreview } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  await resetUserPassword({
    token,
    password,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  await destroySession(req, res);

  res.status(200).json({
    success: true,
    message:
      'Password has been reset successfully. Please sign in with your new password.',
  });
});
