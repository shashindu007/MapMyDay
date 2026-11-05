// MapMyDay · server/src/utils/AppError.js
// An Error with an HTTP status, so any code can throw a clean 4xx.
// Step 1.5 · Week 1 · docs/FILE-STRUCTURE.md

class AppError extends Error {
  // errors: optional list of { field, message } for a form to show next to each input.
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    if (errors) this.errors = errors;
  }
}

module.exports = AppError;
