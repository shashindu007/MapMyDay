// MapMyDay · server/src/middleware/validate.js
// Collects express-validator errors and answers 400 with a list of fields.
// Step 1.9 · Week 1 · docs/FILE-STRUCTURE.md

const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

// Put last in a list of rules: runs after every rule has checked req.body.
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  // One message per field is enough for a form to show.
  const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
  throw new AppError(400, 'Please check the highlighted fields', errors);
};

module.exports = validate;
