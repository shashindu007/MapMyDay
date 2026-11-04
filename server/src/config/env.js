// MapMyDay · server/src/config/env.js
// Reads every environment variable once. Stops the server with a clear message when a required one is missing.
// Step 1.3 · Week 1 · docs/FILE-STRUCTURE.md

require('dotenv').config({ quiet: true });

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((name) => !process.env[name]);

if (missing.length > 0) {
  console.error(`Missing required setting(s) in server/.env: ${missing.join(', ')}. See .env.example.`);
  process.exit(1);
}

module.exports = {
  PORT: Number(process.env.PORT) || 3010,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  // One or more websites that may call the API, separated by commas.
  CORS_ORIGINS: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
