/**
 * AppError — typed application error for consistent API error responses.
 * All route handlers should catch and re-throw as AppError or handle generically.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = 'INTERNAL_ERROR'
  ) {
    super(message)
    this.name = 'AppError'
    // Maintains proper stack trace in V8
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError)
    }
  }

  toJSON() {
    return {
      error: this.message,
      code: this.code,
    }
  }
}

/** Commonly used AppError factories */
export const Errors = {
  unauthorized: () => new AppError('Unauthorized', 401, 'UNAUTHORIZED'),
  forbidden: () => new AppError('Forbidden', 403, 'FORBIDDEN'),
  notFound: (resource = 'Resource') =>
    new AppError(`${resource} not found`, 404, 'NOT_FOUND'),
  conflict: (message = 'Resource already exists') =>
    new AppError(message, 409, 'CONFLICT'),
  badRequest: (message: string) => new AppError(message, 400, 'BAD_REQUEST'),
  tooManyRequests: () => new AppError('Too many requests', 429, 'RATE_LIMITED'),
  internal: (message = 'Internal server error') =>
    new AppError(message, 500, 'INTERNAL_ERROR'),
} as const

/** Type guard */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError
}
