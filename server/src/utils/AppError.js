// MapMyDay · server/src/utils/AppError.js
// An Error with an HTTP status, so any code can throw a clean 4xx.
// Step 1.5 · Week 1 · docs/FILE-STRUCTURE.md

class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = AppError;
