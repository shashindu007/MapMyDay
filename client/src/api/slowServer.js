// MapMyDay · client/src/api/slowServer.js
// Knows when the user has waited 5 seconds for the server, and which words explain it.
// UI-15, Step 6.5 · docs/design/UI-15-settings-and-states.md

export const SLOW_MS = 5000;
// Render's free server goes to sleep after 15 minutes without a request.
const SLEEPS_AFTER_MS = 15 * 60 * 1000;

export const WAKING_WORDS = 'Waking up the server. This can take up to a minute.';
// It answered a moment ago, so it is not asleep. The words must stay true.
export const SLOW_WORDS = 'The server is slow to answer. Still waiting…';

// One watch for all requests. api/client.js tells it when a request starts and ends, and
// hooks/useSlowServer.js reads the words.
export const createSlowWatch = () => {
  const timers = new Map(); // request id -> its 5-second timer
  const slow = new Set(); // the ids that have waited longer than that
  const listeners = new Set();
  let nextId = 1;
  let lastAnswer = -Infinity;
  let words = '';

  const update = () => {
    let next = '';
    // Words that are on the screen stay the same until the wait is over.
    if (slow.size > 0) next = words || (Date.now() - lastAnswer < SLEEPS_AFTER_MS ? SLOW_WORDS : WAKING_WORDS);
    if (next === words) return;
    words = next;
    listeners.forEach((listener) => listener());
  };

  return {
    start() {
      const id = nextId++;
      timers.set(
        id,
        setTimeout(() => {
          slow.add(id);
          update();
        }, SLOW_MS),
      );
      return id;
    },
    // answered: the server said something, an error counts too. No answer does not show that it is awake.
    end(id, answered) {
      if (answered) lastAnswer = Date.now();
      clearTimeout(timers.get(id));
      timers.delete(id);
      slow.delete(id);
      update();
    },
    getWords: () => words,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

export const slowWatch = createSlowWatch();
