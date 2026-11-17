// MapMyDay · client/src/api/analytics.js
// Analytics and focus-session requests.
// Steps 4.2, 4.5 · Week 4 · docs/FILE-STRUCTURE.md

import api from './client';

// The client already returns the server's body ({ success, data }), so each call hands back only data.
// A failed call rejects with an ApiError (message, status, errors).

// session: built by sessionFromTimer() in utils/focusTimer.js.
// -> { session, slot, task, duplicate }. Safe to send twice: the server keeps one copy (client_id).
export const saveFocusSession = (session) => api.post('/analytics/focus-session', session).then((body) => body.data);
