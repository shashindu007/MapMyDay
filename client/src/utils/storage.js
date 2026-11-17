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
