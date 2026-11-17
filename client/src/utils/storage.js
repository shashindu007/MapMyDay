// MapMyDay · client/src/utils/storage.js
// Safe localStorage read and write (try/catch, per-user keys). Also the offline session queue and sent-reminder list.
// Steps 4.1, 4.2, 4.7 · Week 4 · docs/FILE-STRUCTURE.md

// localStorage can throw: storage blocked by the browser, some private windows, or a full disk.
// Every helper here catches that, so a storage problem never breaks a page. It only means
// "not remembered after a refresh".

// One key per user and per thing: 'mapmyday:<userId>:focus'. Two people who share a computer
// never see each other's timer, and a log out does not wipe the next person's data.
export const userKey = (userId, name) => `mapmyday:${userId}:${name}`;

// The saved value, already turned back from text into an object. fallback when missing or broken.
export const readJson = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
};

// true when saved, false when the browser refused.
export const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const removeKey = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to do: if we cannot remove it, we could not have read it either.
  }
};

// ---------- Step 4.2: the queue of focus sessions waiting to be sent ----------
// A finished session goes in here FIRST, and leaves only when the server has it. So a lost
// connection, a closed tab or a crash can never lose it: the next try finds it still here.

const MAX_QUEUE = 50; // a month offline is not normal use; this only stops it growing forever

const asList = (value) => (Array.isArray(value) ? value : []);

export const readQueue = (key) => asList(readJson(key, []));

// Adds one session, unless one with the same client_id is already waiting (two tabs, or a repeat).
export const enqueue = (key, session) => {
  const queue = readQueue(key);
  if (queue.some((s) => s.client_id === session.client_id)) return queue;
  const next = [...queue, session].slice(-MAX_QUEUE);
  writeJson(key, next);
  return next;
};

export const dropFromQueue = (key, clientId) => {
  const next = readQueue(key).filter((s) => s.client_id !== clientId);
  if (next.length === 0) removeKey(key);
  else writeJson(key, next);
  return next;
};
