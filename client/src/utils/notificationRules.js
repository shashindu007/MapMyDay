// MapMyDay · client/src/utils/notificationRules.js
// collectDueTriggers: which reminders are due now. A pure function.
// Step 4.6 · Week 4 · docs/FILE-STRUCTURE.md

// DECIDING, not DOING. Everything here gets its input as arguments (the items, the time, the
// settings, what was already sent) and returns an answer. Nothing here shows a toast, reads
// localStorage or looks at the clock. So every rule can be tested without a browser, and the
// engine (Step 4.7) only has to deliver what these functions return.
//
// Times are minutes since midnight in the user's own timezone: 09:30 -> 570.
// Items are the common shape from dayItems.js: { key, title, status, startMinutes, endMinutes }.

export const TRIGGER_TYPES = ['pre_start', 'start', 'end'];

// The engine wakes every 30 seconds, but a browser slows timers in a hidden tab (to about once a
// minute) and a sleeping laptop stops them. A reminder still counts as "due" for this long after
// its moment. Later than that it is old news: a laptop opened at 15:00 must not pop up the
// "starts in 10 minutes" reminder for a 10:00 meeting.
export const GRACE_MINUTES = 5;

// The morning summary may arrive later than its time (the app was closed), but not all day.
export const DIGEST_WINDOW_MINUTES = 180;

// The same defaults the server gives a new user (User.js, Step 4.7).
export const DEFAULT_PREFS = Object.freeze({
  enabled: true,
  lead_minutes: 10,
  notify_on_start: true,
  notify_on_end: true,
  daily_digest: false,
  digest_time: '08:00',
  quiet_hours: Object.freeze({ enabled: false, start: '22:00', end: '07:00' }),
  browser_push: false,
});

// Done, or not happening: no reminders for these.
const FINISHED = new Set(['completed', 'missed', 'cancelled', 'skipped']);

const toMin = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clock = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

const messageFor = (type, item, lead) => {
  if (type === 'pre_start') return `Starts in ${lead} min: ${item.title} (${clock(item.startMinutes)})`;
  if (type === 'start') return `Starting now: ${item.title}`;
  return `Time is up for ${item.title}. Did you finish?`;
};

// Every reminder today's items could ever give, with the minute it belongs to.
// The key holds the type, the item and the minute. So the same reminder always has the same key
// (it is sent once), but a slot moved to a new time gets a NEW key (and a new reminder).
export const plannedTriggers = (items, prefs) => {
  if (!prefs?.enabled) return [];
  const lead = Number(prefs.lead_minutes) || 0;
  const list = [];
  const add = (type, item, fireAt) =>
    list.push({ key: `${type}:${item.key}:${fireAt}`, type, itemKey: item.key, title: item.title, fireAt, message: messageFor(type, item, lead) });

  for (const item of items) {
    if (FINISHED.has(item.status)) continue; // skip finished items
    if (item.startMinutes === null || item.startMinutes === undefined) continue; // skip items with no time
    // Before midnight would be yesterday: no pre-start reminder for a 00:05 item with a 10-minute lead.
    if (lead > 0 && item.startMinutes - lead >= 0) add('pre_start', item, item.startMinutes - lead);
    if (prefs.notify_on_start) add('start', item, item.startMinutes);
    if (prefs.notify_on_end && item.endMinutes !== null && item.endMinutes !== undefined) add('end', item, item.endMinutes);
  }
  return list.sort((a, b) => a.fireAt - b.fireAt);
};

// Which reminders are due RIGHT NOW and not sent yet?
//   items      today's items (dayItems.js shape)
//   nowMinutes the user's time now, in minutes since midnight
//   prefs      the user's notification settings
//   firedKeys  a Set of keys already sent today
export const collectDueTriggers = (items, nowMinutes, prefs, firedKeys) =>
  plannedTriggers(items, prefs).filter((t) => {
    if (firedKeys.has(t.key)) return false; // sent already: never twice
    if (t.fireAt > nowMinutes || nowMinutes >= t.fireAt + GRACE_MINUTES) return false; // not yet, or too late
    const item = items.find((i) => i.key === t.itemKey);
    // "Starts in 10 min" once it has already started says something wrong: the start reminder covers it.
    if (t.type === 'pre_start' && nowMinutes >= item.startMinutes) return false;
    // "Starting now" for something that has already ended is wrong too.
    if (t.type === 'start' && item.endMinutes !== null && item.endMinutes !== undefined && nowMinutes >= item.endMinutes) return false;
    return true;
  });

// What is still coming today, for the bell: the planned reminders after now.
export const upcomingTriggers = (items, nowMinutes, prefs) => plannedTriggers(items, prefs).filter((t) => t.fireAt > nowMinutes);

// Quiet hours, for example 22:00 to 07:00. Can cross midnight. Start included, end not.
// The same start and end means no quiet time at all (not "quiet all day", which would be a trap).
export const isQuietTime = (nowMinutes, quiet) => {
  if (!quiet?.enabled) return false;
  const start = toMin(quiet.start);
  const end = toMin(quiet.end);
  if (start === end) return false;
  return start < end ? nowMinutes >= start && nowMinutes < end : nowMinutes >= start || nowMinutes < end;
};

// Should the morning summary go out now? Once a day, from its time, for up to 3 hours.
export const isDigestDue = (nowMinutes, prefs, sentToday) => {
  if (!prefs?.enabled || !prefs.daily_digest || sentToday) return false;
  const at = toMin(prefs.digest_time);
  return nowMinutes >= at && nowMinutes < at + DIGEST_WINDOW_MINUTES;
};

// The morning summary's text: "4 things planned today. The first starts at 09:00."
export const digestMessage = (items, nowMinutes) => {
  const open = items.filter((i) => !FINISHED.has(i.status));
  if (open.length === 0) return 'Nothing planned today. Enjoy the free time, or add something with New task.';
  const next = open
    .filter((i) => i.startMinutes !== null && i.startMinutes !== undefined && i.startMinutes >= nowMinutes)
    .sort((a, b) => a.startMinutes - b.startMinutes)[0];
  const count = open.length === 1 ? '1 thing' : `${open.length} things`;
  return next ? `${count} planned today. The next starts at ${clock(next.startMinutes)}: ${next.title}.` : `${count} planned today.`;
};
