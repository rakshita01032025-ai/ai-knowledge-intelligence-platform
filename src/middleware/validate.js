const HttpError = require('../utils/httpError');

// Minimal declarative body validator: { field: { type, required, min, max, enum } }
module.exports = (schema) => (req, res, next) => {
  const errors = [];
  const body = req.body || {};
  for (const [field, rules] of Object.entries(schema)) {
    const value = body[field];
    const missing = value === undefined || value === null || value === '';
    if (rules.required && missing) {
      errors.push(`${field} is required`);
      continue;
    }
    if (missing) continue;
    if (rules.type === 'string' && typeof value !== 'string') errors.push(`${field} must be a string`);
    if (rules.type === 'number' && typeof value !== 'number') errors.push(`${field} must be a number`);
    if (rules.type === 'string' && typeof value === 'string') {
      if (rules.min && value.length < rules.min) errors.push(`${field} must be at least ${rules.min} characters`);
      if (rules.max && value.length > rules.max) errors.push(`${field} must be at most ${rules.max} characters`);
    }
    if (rules.enum && !rules.enum.includes(value)) errors.push(`${field} must be one of: ${rules.enum.join(', ')}`);
  }
  if (errors.length) return next(new HttpError(400, 'Validation failed', errors));
  return next();
};
