/**
 * Wraps an async Express route handler and forwards rejected promises
 * to the centralized error-handling middleware.
 */
export function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
