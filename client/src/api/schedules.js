// MapMyDay · client/src/api/schedules.js
// Schedule requests.
// Step 3.3 · Week 3 · docs/FILE-STRUCTURE.md

import api from './client';

// The client already returns the server's body ({ success, data }), so each call hands back only data.
// A failed call rejects with an ApiError (message, status, errors).

// -> { date, slots } for one day, sorted by start time.
export const getDay = (date) => api.get(`/schedules/${date}`).then((body) => body.data);

// -> { slots } for all days from start to end (at most 31 days), sorted by date then time.
export const getRange = (start_date, end_date) =>
  api.get('/schedules/range', { params: { start_date, end_date } }).then((body) => body.data);

// Replaces the WHOLE day. The server checks everything first; a bad day changes nothing.
// -> { date, slots }
export const saveDay = (date, slots) => api.put(`/schedules/${date}`, { slots }).then((body) => body.data);

// fields: any of title, description, category, priority, status, slot_start_time, slot_end_time. -> { slot }
export const updateSlot = (id, fields) => api.patch(`/schedules/tasks/${id}`, fields).then((body) => body.data);

// -> { slot }
export const updateSlotStatus = (id, status) =>
  api.patch(`/schedules/tasks/${id}/status`, { status }).then((body) => body.data);

export const deleteSlot = (id) => api.delete(`/schedules/tasks/${id}`);
