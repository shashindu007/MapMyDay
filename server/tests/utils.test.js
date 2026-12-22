// MapMyDay · server/tests/utils.test.js
// The small rules everything else stands on: dates, times, overlaps, recurrence, budget states, photo, statuses.
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

// No database here: these are plain functions, so these tests are fast.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { load } from './helpers.js';

const { userToday, isRealDate, isRealMonth, addDays, daysBetween, weekRange, monthRange } = load('../src/utils/dates');
const { fillDays } = load('../src/services/statsService');
const { toMinutes, minutesToTime, padTime } = load('../src/utils/time');
const { normalizeSlots, overlaps } = load('../src/services/scheduleService');
const { matchesRecurrence } = load('../src/services/routineService');
const { budgetState } = load('../src/services/walletService');
const { photoProblem, MAX_PHOTO_CHARS } = load('../src/utils/photo');
const { slotStatusForItem, itemStatusForSlot } = load('../src/utils/status');

describe('dates (Step 3.1)', () => {
  afterEach(() => vi.useRealTimers());

  it.each([
    ['2026-02-28', true],
    ['2026-02-29', false], // 2026 is not a leap year
    ['2028-02-29', true],
    ['2026-02-31', false], // the guide's check
    ['2026-04-31', false],
    ['2026-13-01', false],
    ['2026-1-05', false],
    [' 2026-01-05', false],
    [20260105, false],
    [['2026-01-05'], false],
    [null, false],
  ])('isRealDate(%o) is %s', (value, expected) => {
    expect(isRealDate(value)).toBe(expected);
  });

  it("userToday is the user's own date, not the server's (the guide's Sri Lanka warning)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-26T20:00:00Z')); // 01:30 on the 27th in Colombo
    expect(userToday('Asia/Colombo')).toBe('2026-10-27');
    expect(userToday('UTC')).toBe('2026-10-26');
    expect(userToday('America/New_York')).toBe('2026-10-26');
    expect(userToday('Pacific/Kiritimati')).toBe('2026-10-27'); // UTC+14
  });

  it('addDays crosses months, years and leap days, also backwards', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30'); // a clock-change weekend in Europe
  });

  it('weekRange is Sunday to Saturday', () => {
    expect(weekRange('2026-11-25')).toEqual({ start: '2026-11-22', end: '2026-11-28' }); // a Wednesday
    expect(weekRange('2026-11-22')).toEqual({ start: '2026-11-22', end: '2026-11-28' }); // the Sunday itself
    expect(weekRange('2027-01-01')).toEqual({ start: '2026-12-27', end: '2027-01-02' }); // across a year
  });

  it('monthRange knows how long each month is, and refuses anything that is not YYYY-MM', () => {
    expect(monthRange('2028-02')).toEqual({ start: '2028-02-01', end: '2028-02-29' }); // the guide's check
    expect(monthRange('2026-02').end).toBe('2026-02-28');
    expect(monthRange('2026-04').end).toBe('2026-04-30');
    expect(monthRange('2026-12').end).toBe('2026-12-31');
    expect(() => monthRange('2026-13')).toThrow();
    expect(() => monthRange('2026-1')).toThrow();
  });
});

// docs/bugs/BUG-001-server-freeze.md: '9999-12-31' once froze the whole server.
describe('far years (BUG-001)', () => {
  it.each([
    ['1999-12-31', false],
    ['2000-01-01', true],
    ['2100-12-31', true],
    ['2101-01-01', false],
    ['9999-12-31', false],
    ['0000-01-01', false],
  ])('isRealDate(%o) is %s: only the years 2000 to 2100', (value, expected) => {
    expect(isRealDate(value)).toBe(expected);
  });

  it.each([
    ['2026-11', true],
    ['2000-01', true],
    ['2100-12', true],
    ['1999-12', false],
    ['9999-12', false],
    ['2026-13', false],
    ['2026-1', false],
    [['2026-11'], false],
    [null, false],
  ])('isRealMonth(%o) is %s', (value, expected) => {
    expect(isRealMonth(value)).toBe(expected);
  });

  it('monthRange refuses a far year', () => {
    expect(() => monthRange('9999-12')).toThrow();
  });

  it('addDays fails loudly past year 9999 instead of writing +010000, but still steps past 2100', () => {
    expect(() => addDays('9999-12-31', 1)).toThrow(RangeError);
    expect(addDays('2100-12-31', 1)).toBe('2101-01-01'); // the week of 2100-12-31 ends here
    expect(weekRange('2100-12-31')).toEqual({ start: '2100-12-26', end: '2101-01-01' });
  });

  it('daysBetween counts with numbers', () => {
    expect(daysBetween('2026-11-01', '2026-11-30')).toBe(29);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2); // leap day
    expect(daysBetween('2026-11-02', '2026-11-01')).toBe(-1);
  });

  it('fillDays makes exactly one row per day, and refuses more than 366 days at once', () => {
    const empty = (date) => ({ date, n: 0 });
    const days = fillDays([{ date: '2027-01-01', n: 5 }], '2026-12-30', '2027-01-02', empty);
    expect(days).toEqual([
      { date: '2026-12-30', n: 0 },
      { date: '2026-12-31', n: 0 },
      { date: '2027-01-01', n: 5 },
      { date: '2027-01-02', n: 0 },
    ]);
    expect(fillDays([], '2026-11-02', '2026-11-01', empty)).toEqual([]); // end before start
    expect(fillDays([], '2028-01-01', '2028-12-31', empty)).toHaveLength(366); // a leap year fits
    expect(() => fillDays([], '2026-01-01', '2027-12-31', empty)).toThrow(RangeError);
    // The old loop never ended here: it stepped to '+010000-01', which sorts before '9999-12-31'.
    // Counting first, it makes the one row and stops.
    expect(fillDays([], '9999-12-31', '9999-12-31', empty)).toEqual([{ date: '9999-12-31', n: 0 }]);
    // And the week of 9999-12-31 cannot even be built: addDays refuses to leave year 9999.
    expect(() => weekRange('9999-12-31')).toThrow(RangeError);
  });
});

describe('times (Step 3.1)', () => {
  it.each([
    ['09:30', 570],
    ['9:5', 545],
    ['00:00', 0],
    ['23:59', 1439],
    ['24:00', null],
    ['12:60', null],
    ['noon', null],
    [930, null],
  ])('toMinutes(%o) is %o', (value, expected) => {
    expect(toMinutes(value)).toBe(expected);
  });

  it("padTime('9:5') is '09:05' (two digits sort correctly as text) and refuses non-times", () => {
    expect(padTime('9:5')).toBe('09:05');
    expect(padTime('23:59')).toBe('23:59');
    expect(padTime('25:00')).toBeNull();
    expect(minutesToTime(570)).toBe('09:30');
    expect(['9:00', '10:00'].sort()).toEqual(['10:00', '9:00']); // why padding matters
    expect(['09:00', '10:00'].sort()).toEqual(['09:00', '10:00']);
  });
});

describe('slots (Step 3.2)', () => {
  it('touching slots do not overlap; slots that share any minute do', () => {
    expect(overlaps({ start: '09:00', end: '10:00' }, { start: '10:00', end: '11:00' })).toBe(false);
    expect(overlaps({ start: '09:00', end: '10:00' }, { start: '09:59', end: '11:00' })).toBe(true);
    expect(overlaps({ start: '09:00', end: '12:00' }, { start: '10:00', end: '11:00' })).toBe(true); // one inside the other
  });

  it('normalizeSlots pads, sorts, works out the length and keeps only known fields', () => {
    const clean = normalizeSlots([
      { title: 'B', slot_start_time: '13:00', slot_end_time: '14:30', user: 'someone-else', completed_at: 'x' },
      { title: 'A', slot_start_time: '9:0', slot_end_time: '9:45' },
    ]);
    expect(clean.map((s) => [s.title, s.slot_start_time, s.duration_minutes])).toEqual([['A', '09:00', 45], ['B', '13:00', 90]]);
    expect(clean[1]).not.toHaveProperty('user');
    expect(clean[1]).not.toHaveProperty('completed_at');
  });

  it('normalizeSlots throws a 400 that names the bad slot', () => {
    expect(() => normalizeSlots([{ title: 'Gym', slot_start_time: '10:00', slot_end_time: '09:00' }])).toThrow(/"Gym": the end must be after the start/);
    expect(() => normalizeSlots([
      { title: 'A', slot_start_time: '09:00', slot_end_time: '10:00' },
      { title: 'B', slot_start_time: '09:30', slot_end_time: '11:00' },
    ])).toThrow(/"A" and "B" overlap/);
    try {
      normalizeSlots([{ title: 'x', slot_start_time: 'soon', slot_end_time: '10:00' }]);
    } catch (err) {
      expect(err.status).toBe(400);
    }
  });
});

describe('routine days (Step 3.5)', () => {
  // 2026-12-05 is a Saturday, 2026-12-07 a Monday.
  it.each([
    [{ type: 'daily' }, '2026-12-05', true],
    [{ type: 'weekdays' }, '2026-12-05', false],
    [{ type: 'weekdays' }, '2026-12-07', true],
    [{ type: 'weekends' }, '2026-12-05', true],
    [{ type: 'custom', days_of_week: [1, 3] }, '2026-12-07', true],
    [{ type: 'custom', days_of_week: [1, 3] }, '2026-12-05', false],
    [{ type: 'daily', start_date: '2026-12-06' }, '2026-12-05', false], // before it starts
    [{ type: 'daily', end_date: '2026-12-06' }, '2026-12-07', false], // after it ended
  ])('%o runs on %s: %s', (recurrence, date, expected) => {
    expect(matchesRecurrence(recurrence, date)).toBe(expected);
  });
});

describe('budget states (Step 5.2)', () => {
  it.each([
    [0, null, 'none'],
    [8999, 10000, 'under'],
    [9000, 10000, 'near'], // exactly 90%
    [10000, 10000, 'near'], // spent everything, not over
    [10001, 10000, 'over'],
    [1, 3, 'under'], // whole numbers only: 1/3 would be 0.333...
    [3, 3, 'near'],
  ])('spent %i of %o is %s', (spent, budget, state) => {
    expect(budgetState(spent, budget)).toBe(state);
  });
});

describe('the profile photo check (Step 5.5)', () => {
  const dataUrl = (type, bytes) => `data:image/${type};base64,${Buffer.from(bytes).toString('base64')}`;

  it('accepts real JPEG and PNG bytes', () => {
    expect(photoProblem(dataUrl('jpeg', [0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]))).toBeNull();
    expect(photoProblem(dataUrl('png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]))).toBeNull();
  });

  it.each([
    ['a JPEG named as PNG', dataUrl('png', [0xff, 0xd8, 0xff, 0xe0])],
    ['an SVG', dataUrl('svg+xml', [...Buffer.from('<svg/>')])],
    ['a GIF', dataUrl('gif', [...Buffer.from('GIF89a')])],
    ['text that is too long', `data:image/png;base64,${'A'.repeat(MAX_PHOTO_CHARS)}`],
    ['not base64', 'data:image/png;base64,<script>'],
    ['a number', 42],
  ])('refuses %s', (_, value) => {
    expect(photoProblem(value)).toEqual(expect.any(String));
  });
});

describe('slot and routine statuses (Step 3.6)', () => {
  it("a skipped item is a missed slot, and a missed or cancelled slot is a skipped item; the rest stay", () => {
    expect(slotStatusForItem('skipped')).toBe('missed');
    expect(slotStatusForItem('completed')).toBe('completed');
    expect(itemStatusForSlot('missed')).toBe('skipped');
    expect(itemStatusForSlot('cancelled')).toBe('skipped');
    expect(itemStatusForSlot('in_progress')).toBe('in_progress');
  });
});

describe('one user, one request at a time (BUG-004)', () => {
  const { inTurn, waitingUsers } = load('../src/utils/inTurn');
  const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

  it("runs a user's jobs in order, each after the one before has ended", async () => {
    const log = [];
    const job = (name, ms) => async () => {
      log.push(`${name} starts`);
      await pause(ms);
      log.push(`${name} ends`);
      return name;
    };
    expect(await Promise.all([inTurn('u1', job('a', 20)), inTurn('u1', job('b', 1))])).toEqual(['a', 'b']);
    expect(log).toEqual(['a starts', 'a ends', 'b starts', 'b ends']);
  });

  it('a job that fails gives its own error and does not block the next one', async () => {
    const bad = inTurn('u1', async () => { throw new Error('bad'); });
    const alsoBad = inTurn('u1', () => { throw new Error('at once'); });
    const good = inTurn('u1', async () => 'good');
    await expect(bad).rejects.toThrow('bad');
    await expect(alsoBad).rejects.toThrow('at once');
    expect(await good).toBe('good');
  });

  it('another user does not wait', async () => {
    let finish;
    const slow = inTurn('u1', () => new Promise((resolve) => { finish = resolve; }));
    expect(await inTurn('u2', async () => 'done')).toBe('done'); // while u1 is still busy
    finish();
    await slow;
  });

  it('a job that asks for its own turn again does not wait for itself', async () => {
    expect(await inTurn('u1', () => inTurn('u1', async () => 'inside'))).toBe('inside');
  });

  it('forgets a user when nothing is waiting, so memory does not grow', async () => {
    await inTurn('u1', async () => {});
    await pause(5);
    expect(waitingUsers()).toBe(0);
  });
});
