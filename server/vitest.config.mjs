// MapMyDay · server/vitest.config.mjs
// Vitest settings for the server tests in tests/: Node, one process per test file, room for the first MongoDB download.
// Step 5.7 · Week 5 · docs/FILE-STRUCTURE.md

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'node',
    // Each test file runs in its own process, with its own in-memory database (tests/helpers.js),
    // so files can run at the same time without seeing each other's data.
    pool: 'forks',
    // bcrypt with 12 rounds takes about 0.3 s per hash, and a test may register several users.
    testTimeout: 30_000,
    // The very first run downloads MongoDB for the memory server, which can take a few minutes.
    hookTimeout: 300_000,
  },
});
