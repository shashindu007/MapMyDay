// MapMyDay · client/src/api/auth.js
// register, login, me, updateProfile, changePassword, logout.
// Step 2.4 · Week 2 · docs/FILE-STRUCTURE.md

import api from './client';

// The client already returns the server's body ({ success, data }), so each call hands back only data.
// A failed call rejects with an ApiError (message, status, errors).

// -> { user, token }
export const register = ({ name, email, password, timezone }) =>
  api.post('/auth/register', { name, email, password, timezone }).then((body) => body.data);

// -> { user, token }
export const login = ({ email, password }) => api.post('/auth/login', { email, password }).then((body) => body.data);

// -> { user }
export const me = () => api.get('/auth/me').then((body) => body.data);

// fields: any of name, email, timezone, currency, bio, phone, location, notification_preferences
// (only the settings that change). -> { user }
export const updateProfile = (fields) => api.put('/auth/update-profile', fields).then((body) => body.data);

// -> { user, token }. The old token stops working, so the new one must be saved.
export const changePassword = ({ currentPassword, newPassword }) =>
  api.put('/auth/change-password', { currentPassword, newPassword }).then((body) => body.data);

export const logout = () => api.post('/auth/logout');

// Step 5.5: the profile photo has its own routes (it is too big for the 100 KB limit of the others).
// -> { profile_image }: 'data:image/jpeg;base64,...', or '' when there is none
export const getPhoto = () => api.get('/auth/profile-photo').then((body) => body.data);
// dataUrl: made small by shrinkPhoto (utils/image.js). -> { user }
export const savePhoto = (dataUrl) => api.put('/auth/profile-photo', { profile_image: dataUrl }).then((body) => body.data);
// -> { user }
export const deletePhoto = () => api.delete('/auth/profile-photo').then((body) => body.data);
