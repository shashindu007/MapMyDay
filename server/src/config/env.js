// MapMyDay · server/src/config/env.js
// Reads every environment variable once. Stops the server with a clear message when a required one is missing, JWT_SECRET is weak, or CORS is *. Warns when the live server has no CORS_ORIGIN.
// Steps 1.3, 5.6, 6.1 · Weeks 1, 5, 6 · docs/FILE-STRUCTURE.md

require('dotenv').config({ quiet: true });

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((name) => !process.env[name]);

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

if (missing.length > 0) {
  stop(`Missing required setting(s) in server/.env: ${missing.join(', ')}. See .env.example.`);
}

// Step 5.6 (guide Part 7: "JWT_SECRET is long and random"). Anyone who guesses the secret can make
// a login token for ANY user, so a short one, or the example text copied from .env.example, is refused.
// The command in .env.example makes a 96-character one.
const MIN_SECRET_LENGTH = 32;
const EXAMPLE_SECRET = 'replace-with-a-long-random-string';
if (process.env.JWT_SECRET.length < MIN_SECRET_LENGTH || process.env.JWT_SECRET === EXAMPLE_SECRET) {
  stop(`JWT_SECRET in server/.env must be a random text of at least ${MIN_SECRET_LENGTH} characters. Make one with the command in .env.example.`);
}

// One or more websites that may call the API, separated by commas.
const CORS_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
// '*' would let every website on the internet call the API from a visitor's browser.
if (CORS_ORIGINS.includes('*')) {
  stop('CORS_ORIGIN cannot be *. Write your website address, like https://mapmyday.pages.dev');
}
// Step 6.1: the live server starts before the website exists (Render in 6.3, Cloudflare in 6.4), so
// a missing CORS_ORIGIN is only a warning. Until it is set, the live website gets CORS errors.
const NODE_ENV = process.env.NODE_ENV || 'development';
if (NODE_ENV === 'production' && !process.env.CORS_ORIGIN) {
  console.warn('CORS_ORIGIN is not set, so only http://localhost:5173 may call the API. Set it to your website address (Step 6.4).');
}

module.exports = {
  PORT: Number(process.env.PORT) || 3010,
  NODE_ENV,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  CORS_ORIGINS,
};
