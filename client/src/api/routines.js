// MapMyDay · client/src/api/routines.js
// Routine requests.
// Step 3.4 · Week 3 · docs/FILE-STRUCTURE.md

import api from './client';

// The names shown for each recurrence type.
export const RECURRENCE_LABELS = {
  daily: 'Every day',
  weekdays: 'Weekdays',
  weekends: 'Weekends',
  custom: 'Custom days',
};

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// The client already returns the server's body ({ success, data }), so each call hands back only data.
// A failed call rejects with an ApiError (message, status, errors).

// -> { routines }
export const listRoutines = (activeOnly = false) =>
  api.get('/routines', { params: activeOnly ? { active_only: 'true' } : undefined }).then((body) => body.data);

// -> { routine }
export const getRoutine = (id) => api.get(`/routines/${id}`).then((body) => body.data);

// fields: name, description, color, icon, recurrence, items. -> { routine }
export const createRoutine = (fields) => api.post('/routines', fields).then((body) => body.data);

// -> { routine }
export const updateRoutine = (id, fields) => api.put(`/routines/${id}`, fields).then((body) => body.data);

// Sets the on/off switch. -> { routine }
export const toggleRoutine = (id, is_active) =>
  api.patch(`/routines/${id}/activate`, { is_active }).then((body) => body.data);

export const deleteRoutine = (id) => api.delete(`/routines/${id}`);

// That day's copies of the routines. The server creates missing ones and puts timed items
// into the day's schedule, so call this before reading the day's slots. -> { date, instances }
export const getDailyRoutines = (date) => api.get(`/routines/daily/${date}`).then((body) => body.data);

// status: 'completed', 'skipped', or 'pending' to reopen. Also updates the item's slot. -> { instance }
export const setItemStatus = (instanceId, itemId, status) =>
  api.patch(`/routines/instances/${instanceId}/items/${itemId}/complete`, { status }).then((body) => body.data);
