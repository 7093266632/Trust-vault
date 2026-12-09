import { body, validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

export function handleValidationErrors(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formatted = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return next(
    new ApiError(400, formatted[0]?.message || 'Validation failed', formatted)
  );
}

const strongPasswordRule = (fieldName = 'password') =>
  body(fieldName)
    .isString()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one number');

export const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  strongPasswordRule('password'),
  body('confirmPassword')
    .isString()
    .withMessage('Please confirm your password')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
  handleValidationErrors,
];

export const loginValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .isString()
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors,
];

export const forgotPasswordValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  handleValidationErrors,
];

export const resetPasswordValidation = [
  body('token')
    .trim()
    .isLength({ min: 32, max: 128 })
    .withMessage('Reset token is invalid or malformed')
    .matches(/^[a-fA-F0-9]+$/)
    .withMessage('Reset token format is invalid'),
  strongPasswordRule('password'),
  body('confirmPassword')
    .isString()
    .withMessage('Please confirm your new password')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
  handleValidationErrors,
];
