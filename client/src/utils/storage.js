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

// ---------------------------------------------------------------------------------------------
// Step 4.7: the list of reminders sent today, and which tab sends them.
// ---------------------------------------------------------------------------------------------

// The reminders already sent, for ONE day: { date, sent: [{ key, type, title, message, at }] }.
// It stops repeats (a key in the list is never sent again) and it feeds the bell.
// Saved with the date, so a new day starts with an empty list by itself.
export const readSentLog = (key, date) => {
  const log = readJson(key);
  return log && log.date === date && Array.isArray(log.sent) ? log : { date, sent: [] };
};

export const addToSentLog = (key, date, entries) => {
  const log = readSentLog(key, date);
  const next = { date, sent: [...log.sent, ...entries] };
  writeJson(key, next);
  return next;
};

// Two open tabs must not both send the same reminder. So one tab is the "leader": it writes
// { tabId, until } and renews it every few seconds. Another tab only takes over when `until`
// has passed (the leader was closed or its computer slept).
// Returns true when this tab leads now.
export const tryLead = (key, tabId, now, ttlMs) => {
  const current = readJson(key);
  if (current && current.tabId !== tabId && current.until > now) return false;
  writeJson(key, { tabId, until: now + ttlMs });
  // Read it back: if two tabs wrote at the same moment, only the last one written leads.
  // null means storage does not work at all; then this tab cannot know about others, so it leads.
  const written = readJson(key);
  return written === null || written.tabId === tabId;
};

// A closing leader steps down at once, so another tab does not wait for `until`.
export const releaseLead = (key, tabId) => {
  if (readJson(key)?.tabId === tabId) removeKey(key);
};
