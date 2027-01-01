import { AppError } from '../utils/errors.js';

/**
 * Validates req.body (or params/query) against a Zod schema.
 * On success, replaces the target object with Zod's cleaned/coerced output
 * so controllers never deal with raw strings or unexpected fields.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError(details[0].message, 400, details));
    }
    req.body = parsed.data;
    return next();
  };
}

export function validateParams(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'params',
        message: issue.message,
      }));
      return next(new AppError(details[0].message, 400, details));
    }
    req.params = parsed.data;
    return next();
  };
}
