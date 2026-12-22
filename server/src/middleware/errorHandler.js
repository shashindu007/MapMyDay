// MapMyDay · server/src/middleware/errorHandler.js
// notFound (404) and the final error handler that turns any error into clean JSON. Production hides details.
// Steps 1.5, 5.6, 6.1 · Weeks 1, 5, 6 · docs/FILE-STRUCTURE.md

const AppError = require('../utils/AppError');

// Runs only when no route matched the request.
const notFound = (req, res, next) => {
  next(new AppError(404, `Not found: ${req.method} ${req.originalUrl}`));
};

// A unique index names every field in it, owner first: { user, scheduled_date, slot_start_time }.
// The LAST field is the one the user chose, so it picks the message. Never the value itself.
const DUPLICATE_MESSAGES = {
  email: 'Email is already registered',
  slot_start_time: 'Another slot already starts at this time',
  name: 'A category with this name already exists',
  category: 'This category already has a budget for this month',
};

// insertMany (several documents at once) gives no keyValue, only a text with the index name in it:
// "... index: user_1_scheduled_date_1_slot_start_time_1 dup key: ...". The name ends with the same
// last field (BUG-006).
const fieldFromIndexName = (message = '') => {
  const index = / index: (\S+) /.exec(message)?.[1] ?? '';
  return Object.keys(DUPLICATE_MESSAGES).find((field) => index.endsWith(`_${field}_1`));
};

const duplicateError = (err) => {
  const field = Object.keys(err.keyValue || err.keyPattern || {}).at(-1) ?? fieldFromIndexName(err.message);
  return new AppError(400, DUPLICATE_MESSAGES[field] || 'This already exists');
};

// 'notification_preferences.lead_minutes' -> 'lead minutes'
const label = (path = '') => path.split('.').at(-1).replace(/_/g, ' ');

// Our own schema messages ('Time must look like 09:30') are kept. Mongoose's built-in ones are not:
// they are database words with the user's value inside, like
//   Cast to Number failed for value "[ 5 ]" (type Array) at path "actual_duration_minutes" for model "ScheduleTask"
// Every built-in message names the path in backticks or says "Cast to", so that is how we spot one.
const FALLBACK = {
  required: (f) => `${f} is required`,
  maxlength: (f) => `${f} is too long`,
  minlength: (f) => `${f} is too short`,
  enum: (f) => `${f} is not one of the allowed values`,
  min: (f) => `${f} is too small`,
  max: (f) => `${f} is too big`,
};
const fieldMessage = (e) => {
  const builtIn = e.name === 'CastError' || e.message.includes('`') || e.message.startsWith('Cast to');
  if (!builtIn) return e.message;
  const message = (FALLBACK[e.kind] || ((f) => `${f} has the wrong type or form`))(label(e.path));
  return message.charAt(0).toUpperCase() + message.slice(1);
};

// Turns the errors Mongoose and the JSON reader throw into 4xx answers with a readable message.
const toClientError = (err) => {
  if (err.code === 11000) return duplicateError(err);
  if (err.name === 'CastError') return new AppError(400, `Invalid ${label(err.path)}`);
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: fieldMessage(e) }));
    return new AppError(400, errors.map((e) => e.message).join(', '), errors);
  }
  if (err.type === 'entity.parse.failed') return new AppError(400, 'Invalid JSON');
  if (err.type === 'entity.too.large') return new AppError(413, 'The request is too large');
  return err;
};

// Four arguments tell Express this is an error handler.
const errorHandler = (err, req, res, next) => {
  const error = toClientError(err);
  // Only a real 4xx is the client's mistake. Anything else (no status, 5xx, a strange number) is ours.
  const isClientError = Number.isInteger(error.status) && error.status >= 400 && error.status < 500;
  const status = isClientError ? error.status : 500;

  // A 500 is a bug: log everything for us, show nothing private (no stack, no database text) to the user.
  if (!isClientError) console.error(err);

  res.status(status).json({
    success: false,
    message: isClientError ? error.message : 'Server error',
    ...(isClientError && error.errors && { errors: error.errors }),
  });
};

module.exports = { notFound, errorHandler };
