// MapMyDay · server/src/app.js
// Builds the Express app: safety middleware, routes, then the error handlers. Exports app. No app.listen() here.
// Steps 1.2, 1.4, 1.5 · Week 1 · docs/FILE-STRUCTURE.md

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const taskRoutes = require('./routes/taskRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const routineRoutes = require('./routes/routineRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const walletRoutes = require('./routes/walletRoutes');

const app = express();

// 1. Safety: runs for every request, in this order.
app.set('trust proxy', env.TRUST_PROXY); // how many machines the host puts in front, so req.ip is the real visitor (BUG-002)
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS }));
// Step 5.5: the one request that may be bigger. A photo is up to 200 KB of text; in JSON that is
// about 200 KB too (base64 needs no escaping), so 300 KB leaves room and nothing more. This runs
// FIRST for that one route: the body is then read, and the 100 KB reader below skips it.
app.put('/api/auth/profile-photo', express.json({ limit: '300kb' }));
// Every other request: 100 KB at most, which protects the free database (guide Part 3).
app.use(express.json({ limit: '100kb' }));
if (env.NODE_ENV === 'development') app.use(morgan('dev'));
app.use('/api', apiLimiter);

// 2. Routes
app.get('/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/routines', routineRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/wallet', walletRoutes);

// 3. Errors: always last.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
