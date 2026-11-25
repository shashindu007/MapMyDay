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
app.set('trust proxy', 1); // the host puts one proxy in front, so read the real user IP from it
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS }));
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
