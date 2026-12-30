// MapMyDay · client/src/api/slowServer.test.js
// Tests for the watch that says why the user is waiting.
// UI-15 · docs/design/UI-15-settings-and-states.md

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SLOW_MS, SLOW_WORDS, WAKING_WORDS, createSlowWatch } from './slowServer';

const MINUTE = 60 * 1000;

describe('createSlowWatch', () => {
  let watch;
  beforeEach(() => {
    vi.useFakeTimers();
    watch = createSlowWatch();
  });
  afterEach(() => vi.useRealTimers());

  it('says nothing while the answers are fast', () => {
    const id = watch.start();
    vi.advanceTimersByTime(SLOW_MS - 1);
    watch.end(id, true);
    vi.advanceTimersByTime(MINUTE);
    expect(watch.getWords()).toBe('');
  });

  it('says that the server is waking up after 5 seconds, until the answer is there', () => {
    const id = watch.start();
    vi.advanceTimersByTime(SLOW_MS);
    expect(watch.getWords()).toBe(WAKING_WORDS);
    watch.end(id, true);
    expect(watch.getWords()).toBe('');
  });

  it('waits for the last slow request, not only for the first', () => {
    const first = watch.start();
    const second = watch.start();
    vi.advanceTimersByTime(SLOW_MS);
    watch.end(first, true);
    // The words do not change in the middle of the wait, although there was an answer.
    expect(watch.getWords()).toBe(WAKING_WORDS);
    watch.end(second, true);
    expect(watch.getWords()).toBe('');
  });

  it('does not say "waking up" when the server answered a few minutes ago', () => {
    watch.end(watch.start(), true);
    vi.advanceTimersByTime(14 * MINUTE);
    watch.start();
    vi.advanceTimersByTime(SLOW_MS);
    expect(watch.getWords()).toBe(SLOW_WORDS);
  });

  it('says it again after a long pause, because the server sleeps then', () => {
    watch.end(watch.start(), true);
    vi.advanceTimersByTime(15 * MINUTE);
    watch.start();
    vi.advanceTimersByTime(SLOW_MS);
    expect(watch.getWords()).toBe(WAKING_WORDS);
  });

  it('does not take a request without an answer as a sign that the server is awake', () => {
    watch.end(watch.start(), false);
    watch.start();
    vi.advanceTimersByTime(SLOW_MS);
    expect(watch.getWords()).toBe(WAKING_WORDS);
  });

  it('tells the listeners only when the words change', () => {
    const listener = vi.fn();
    const stop = watch.subscribe(listener);
    const ids = [watch.start(), watch.start(), watch.start()];
    vi.advanceTimersByTime(SLOW_MS);
    expect(listener).toHaveBeenCalledTimes(1);
    ids.forEach((id) => watch.end(id, true));
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
    watch.start();
    vi.advanceTimersByTime(SLOW_MS);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
