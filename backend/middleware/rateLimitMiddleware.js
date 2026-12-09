import rateLimit from 'express-rate-limit';

function buildRateLimitResponse(message) {
  return {
    success: false,
    error: {
      message,
      statusCode: 429,
    },
  };
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.LOGIN_RATE_LIMIT_MAX) || 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: buildRateLimitResponse(
    'Too many login attempts from this IP. Please try again after 15 minutes.'
  ),
});

export const forgotPasswordRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RESET_RATE_LIMIT_MAX) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: buildRateLimitResponse(
    'Too many password reset requests from this IP. Please try again later.'
  ),
});

export const resetPasswordRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RESET_RATE_LIMIT_MAX) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: buildRateLimitResponse(
    'Too many password reset attempts from this IP. Please try again later.'
  ),
});
