import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { logAuditEvent } from './auditService.js';

const BCRYPT_ROUNDS = 12;
// Pre-computed dummy bcrypt hash used to keep timing consistent when an email is not found.
const DUMMY_PASSWORD_HASH =
  '$2a$12$C6UzMDM.H6dfI/f/IKcEe.6R9N2A0mQn9H5Y6u0y3QJQ6cQ6Q6Q6O';

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Authentication service unavailable: MongoDB Atlas is not connected.'
    );
  }
}

export async function registerUser({ name, email, password, ip, userAgent = null }) {
  ensureDbConnected();

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: passwordHash,
    role: 'user',
    isActive: true,
  });

  await logAuditEvent({
    actorUserId: user._id,
    actorEmail: user.email,
    action: 'USER_REGISTERED',
    ipAddress: ip,
    userAgent,
    metadata: { role: user.role },
  });

  return user;
}

export async function authenticateUser({ email, password, ip, userAgent = null }) {
  ensureDbConnected();

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  const candidateHash = user?.password || DUMMY_PASSWORD_HASH;
  const passwordValid = await bcrypt.compare(password, candidateHash);

  if (!user || !user.isActive || !passwordValid) {
    await logAuditEvent({
      actorUserId: user?._id || null,
      actorEmail: normalizedEmail,
      action: 'USER_LOGIN_FAILED',
      ipAddress: ip,
      userAgent,
      metadata: {
        reason: !user
          ? 'user_not_found'
          : !user.isActive
          ? 'account_inactive'
          : 'invalid_password',
      },
    });
    throw new ApiError(401, 'Invalid email or password.');
  }

  await logAuditEvent({
    actorUserId: user._id,
    actorEmail: user.email,
    action: 'USER_LOGIN',
    ipAddress: ip,
    userAgent,
    metadata: { role: user.role },
  });

  return user;
}

export async function createPasswordResetToken({ email, ip, userAgent = null }) {
  ensureDbConnected();

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || !user.isActive) {
    return { issued: false, devResetPreview: null };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(
    Date.now() + env.resetTokenTtlMinutes * 60 * 1000
  );

  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpires = expiresAt;
  await user.save();

  await logAuditEvent({
    actorUserId: user._id,
    actorEmail: user.email,
    action: 'PASSWORD_RESET_REQUESTED',
    ipAddress: ip,
    userAgent,
    metadata: { expiresAt: expiresAt.toISOString() },
  });

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
  if (env.nodeEnv !== 'production') {
    console.info(
      `[Auth][Dev Reset Link] ${normalizedEmail} -> ${resetUrl} (expires ${expiresAt.toISOString()})`
    );
  }

  return {
    issued: true,
    devResetPreview:
      env.nodeEnv === 'development'
        ? {
            resetUrl,
            token: rawToken,
            expiresAt,
          }
        : null,
  };
}

export async function resetUserPassword({ token, password, ip, userAgent = null }) {
  ensureDbConnected();

  const tokenHash = crypto
    .createHash('sha256')
    .update(token.trim())
    .digest('hex');

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
    isActive: true,
  }).select('+resetPasswordTokenHash +resetPasswordExpires +password');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpires = null;
  await user.save();

  // Invalidate all existing sessions for this user in MongoDB Atlas.
  if (mongoose.connection.db) {
    const sessionsCollection = mongoose.connection.db.collection('sessions');
    await sessionsCollection.deleteMany({
      session: { $regex: `"userId":"${user._id.toString()}"` },
    });
  }

  await logAuditEvent({
    actorUserId: user._id,
    actorEmail: user.email,
    action: 'PASSWORD_RESET',
    ipAddress: ip,
    userAgent,
    metadata: { sessionsInvalidated: true },
  });

  return user;
}
