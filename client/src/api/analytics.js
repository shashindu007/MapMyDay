// MapMyDay · client/src/api/analytics.js
// Analytics and focus-session requests.
// Steps 4.2, 4.5 · Week 4 · docs/FILE-STRUCTURE.md

import api from './client';

// The client already returns the server's body ({ success, data }), so each call hands back only data.
// A failed call rejects with an ApiError (message, status, errors).

// session: built by sessionFromTimer() in utils/focusTimer.js.
// -> { session, slot, task, duplicate }. Safe to send twice: the server keeps one copy (client_id).
export const saveFocusSession = (session) => api.post('/analytics/focus-session', session).then((body) => body.data);

// The read routes (Step 4.4). Every list of days has one row per day, with zeros for empty days.
const get = (path, params) => api.get(path, { params }).then((body) => body.data);

export const getSummary = () => get('/analytics/summary');
export const getWeekly = (date) => get('/analytics/weekly', { date });
export const getMonthly = (month) => get('/analytics/monthly', { month }); // '2026-11'
export const getTrends = (days) => get('/analytics/trends', { days });
export const getTimeManagement = (days) => get('/analytics/time-management', { days });
export const getFocusInsights = (days) => get('/analytics/focus-insights', { days });
