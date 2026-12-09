import mongoose from 'mongoose';
import { getClearCookieOptions, SESSION_COOKIE_NAME } from '../config/session.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verifies the server-side session and loads the active user from MongoDB.
 * Destroys stale sessions if the account was deleted or deactivated.
 */
export const requireAuth = asyncHandler(async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Authentication service unavailable: database not connected.');
  }

  const userId = req.session?.userId;
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  const user = await User.findById(userId);
  if (!user || !user.isActive) {
    await new Promise((resolve) => {
      req.session.destroy(() => resolve());
    });
    res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
    throw new ApiError(401, 'Session is no longer valid. Please log in again.');
  }

  req.user = user;
  next();
});

/**
 * Role-based authorization middleware for admin or specialized endpoints.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action.')
      );
    }
    return next();
  };
}

/**
 * Reusable owner-or-admin authorization helper for Phase 3 resource protection.
 */
export function requireOwnerOrAdmin(resolveOwnerId) {
  return asyncHandler(async (req, _res, next) => {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required.');
    }
    if (req.user.role === 'admin') {
      return next();
    }
    const ownerId = await resolveOwnerId(req);
    if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Access denied: owner or admin privileges required.');
    }
    return next();
  });
}
