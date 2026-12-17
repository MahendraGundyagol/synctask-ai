import { AppError } from '../utils/AppError.js';

/**
 * Validates request payloads against a Zod schema on the specified property ('body' | 'query' | 'params').
 */
export const validate = (schema, target = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[target]);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || target,
      message: issue.message,
    }));
    return next(new AppError('Validation failed', 400, details));
  }

  req[target] = result.data;
  next();
};
