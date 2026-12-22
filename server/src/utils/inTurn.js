// MapMyDay · server/src/utils/inTurn.js
// inTurn(userId, work) and oneAtATime(handler): one user's schedule requests run one after another, never mixed.
// BUG-004 · docs/bugs/BUG-004-mixed-day-saves.md

const { AsyncLocalStorage } = require('node:async_hooks');

// WHY: saving a day deletes the old slots and then adds the new ones. Two saves at the same moment
// could both delete first and then both add, and the day held slots from both. The same user's
// second request now waits here until the first has finished. Other users never wait.
//
// This works inside ONE running server, which is what we have. Several servers would need a
// database transaction instead.

const lastJob = new Map(); // user id -> a promise that ends when this user's newest job has ended
const current = new AsyncLocalStorage(); // whose turn the running code already has

const inTurn = (userId, work) => {
  const user = String(userId);
  // Called again from inside its own turn: run it now. Waiting for itself would never end.
  if (current.getStore() === user) return work();

  const job = (lastJob.get(user) ?? Promise.resolve()).then(() => current.run(user, work));
  // The next job waits for this one to end, not to succeed: a failed request must not block the others.
  const ended = job.then(() => {}, () => {}).then(() => {
    if (lastJob.get(user) === ended) lastJob.delete(user); // nobody is waiting: forget this user
  });
  lastJob.set(user, ended);
  return job;
};

// For a route handler that runs after requireAuth.
const oneAtATime = (handler) => (req, res) => inTurn(req.user.id, () => handler(req, res));

module.exports = { inTurn, oneAtATime, waitingUsers: () => lastJob.size };
