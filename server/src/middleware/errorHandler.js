// MapMyDay · server/src/middleware/errorHandler.js
// notFound (404) and the final error handler that turns any error into clean JSON. Production hides details.
// Steps 1.5, 6.1 · Weeks 1, 6 · docs/FILE-STRUCTURE.md

const AppError = require('../utils/AppError');

// Runs only when no route matched the request.
const notFound = (req, res, next) => {
  next(new AppError(404, `Not found: ${req.method} ${req.originalUrl}`));
};

// Turns the errors Mongoose and the JSON reader throw into 400s with a readable message.
const toClientError = (err) => {
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'Value';
    return new AppError(400, `${field} already exists`);
  }
  if (err.name === 'CastError') return new AppError(400, `Invalid ${err.path}`);
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new AppError(400, errors.map((e) => e.message).join(', '), errors);
  }
  if (err.type === 'entity.parse.failed') return new AppError(400, 'Invalid JSON');
  return err;
};

// Four arguments tell Express this is an error handler.
const errorHandler = (err, req, res, next) => {
  const error = toClientError(err);
  const status = error.status || 500;

  // A 500 is a bug: log everything for us, show nothing private to the user.
  if (status === 500) console.error(err);

  res.status(status).json({
    success: false,
    message: status === 500 ? 'Server error' : error.message,
    ...(status !== 500 && error.errors && { errors: error.errors }),
  });
};

module.exports = { notFound, errorHandler };
