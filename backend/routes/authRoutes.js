import { Router } from 'express';
import {
  forgotPassword,
  getCsrfToken,
  getCurrentUser,
  login,
  logout,
  register,
  resetPassword,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  forgotPasswordRateLimiter,
  loginRateLimiter,
  resetPasswordRateLimiter,
} from '../middleware/rateLimitMiddleware.js';
import {
  forgotPasswordValidation,
  loginValidation,
  registerValidation,
  resetPasswordValidation,
} from '../middleware/validationMiddleware.js';

const router = Router();

router.get('/csrf-token', getCsrfToken);
router.post('/register', registerValidation, register);
router.post('/login', loginRateLimiter, loginValidation, login);
router.post('/logout', logout);
router.get('/me', requireAuth, getCurrentUser);
router.post(
  '/forgot-password',
  forgotPasswordRateLimiter,
  forgotPasswordValidation,
  forgotPassword
);
router.post(
  '/reset-password',
  resetPasswordRateLimiter,
  resetPasswordValidation,
  resetPassword
);

export default router;
