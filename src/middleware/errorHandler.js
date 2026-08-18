const config = require('../config');

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  const status = err.status || 500;
  const body = { error: err.message || 'Internal server error' };
  if (err.details) body.details = err.details;
  if (status >= 500 && config.env !== 'test') console.error(err);
  res.status(status).json(body);
};
