const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/httpError');

module.exports = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Missing bearer token'));
  try {
    req.user = jwt.verify(token, config.jwtSecret);
    return next();
  } catch {
    return next(new HttpError(401, 'Invalid or expired token'));
  }
};
