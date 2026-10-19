// MapMyDay · server/src/server.js
// Starts the app: loads .env, connects to MongoDB, then calls app.listen(). Clear log line on start.
// Steps 1.2, 1.3, 6.1 · Weeks 1, 6 · docs/FILE-STRUCTURE.md

const env = require('./config/env');
const { connectDb } = require('./config/db');
const app = require('./app');

const start = async () => {
  await connectDb();
  console.log('Connected to MongoDB');
  app.listen(env.PORT, () => console.log(`API on port ${env.PORT} (${env.NODE_ENV})`));
};

start().catch((err) => {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  process.exit(1);
});
