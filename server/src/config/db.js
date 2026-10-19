// MapMyDay · server/src/config/db.js
// Connects to MongoDB with Mongoose.
// Step 1.3 · Week 1 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');
const env = require('./env');

// Give up after 5 seconds instead of the default 30, so a stopped database is noticed quickly.
const connectDb = () => mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

module.exports = { connectDb };
