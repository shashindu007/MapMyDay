// MapMyDay · server/src/server.js
// Starts the app: loads .env, connects to MongoDB, then calls app.listen(). Clear log line on start.
// Steps 1.2, 1.3, 6.1 · Weeks 1, 6 · docs/FILE-STRUCTURE.md

const env = require('./config/env');
const { connectDb } = require('./config/db');
const app = require('./app');

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const start = async () => {
  try {
    await connectDb();
  } catch (err) {
    stop(`Could not connect to MongoDB: ${err.message}`);
  }
  console.log('Connected to MongoDB');

  // Express 5 hands a listen error (like a port that is already in use) to this callback. Without
  // the check, the log would say "API on port 3010" while nothing was listening. (Step 6.1)
  app.listen(env.PORT, (err) => {
    if (err) {
      const reason = err.code === 'EADDRINUSE' ? 'it is already in use (is the server running in another terminal?)' : err.message;
      stop(`Could not start the API on port ${env.PORT}: ${reason}`);
    }
    // The websites list is the first thing to check when the live site shows a CORS error.
    console.log(`API on port ${env.PORT} (${env.NODE_ENV}), accepting requests from ${env.CORS_ORIGINS.join(', ')}`);
  });
};

start();
