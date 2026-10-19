// MapMyDay · server/src/app.js
// Builds the Express app: safety middleware, routes, then the error handlers. Exports app. No app.listen() here.
// Steps 1.2, 1.4, 1.5 · Week 1 · docs/FILE-STRUCTURE.md

const express = require('express');

const app = express();

app.get('/health', (req, res) => res.json({ ok: true }));

module.exports = app;
