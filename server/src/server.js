// MapMyDay · server/src/server.js
// Starts the app: loads .env, connects to MongoDB, then calls app.listen(). Clear log line on start.
// Steps 1.2, 1.3, 6.1 · Weeks 1, 6 · docs/FILE-STRUCTURE.md

require('dotenv').config();
const app = require('./app');

const port = process.env.PORT || 3010;

app.listen(port, () => console.log(`API on port ${port}`));
