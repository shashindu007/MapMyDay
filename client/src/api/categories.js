// MapMyDay · client/src/api/categories.js
// Category requests.
// Step 2.6 · Week 2 · docs/FILE-STRUCTURE.md

import api from './client';

// The client already returns the server's body ({ success, data }), so each call hands back only data.
// A failed call rejects with an ApiError (message, status, errors).

// kind: 'task' or 'spend'. Leave it out to get both. -> { categories }
export const listCategories = (kind) =>
  api.get('/categories', { params: kind ? { kind } : undefined }).then((body) => body.data);

// -> { category }
export const getCategory = (id) => api.get(`/categories/${id}`).then((body) => body.data);

// kind can only be set here. It cannot change later. -> { category }
export const createCategory = ({ name, color, icon, kind }) =>
  api.post('/categories', { name, color, icon, kind }).then((body) => body.data);

// fields: any of name, color, icon. -> { category }
export const updateCategory = (id, fields) => api.put(`/categories/${id}`, fields).then((body) => body.data);

export const deleteCategory = (id) => api.delete(`/categories/${id}`);
