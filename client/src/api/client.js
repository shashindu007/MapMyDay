// MapMyDay · client/src/api/client.js
// The one axios instance: baseURL, 70 s timeout, adds the token, handles 401, wakes the sleeping server.
// Steps 2.3, 6.5, UI-15 · Weeks 2, 6 · docs/FILE-STRUCTURE.md

import axios from 'axios';
import { slowWatch } from './slowServer';

export const TOKEN_KEY = 'token';
export const USER_KEY = 'user';

// These answer 401 for a wrong email or password. That is a form error, not "session ended".
const LOGIN_URLS = ['/auth/login', '/auth/register'];

// Every failed request becomes one of these, so a page only needs error.message (and error.errors for a form).
export class ApiError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 means the server never answered
    this.errors = errors; // [{ field, message }] from the server's validate step
  }

  // The same list as { email: 'Enter a valid email' }, so a form can show each message under its input.
  get fields() {
    return Object.fromEntries((this.errors || []).map((e) => [e.field, e.message]));
  }
}

// localStorage can throw (blocked storage, some private windows), so every use is wrapped.
export const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const clearSession = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Nothing saved, nothing to clear.
  }
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 70000, // a sleeping free server needs up to a minute
});

api.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.watchId = slowWatch.start(); // after 5 seconds the page says why it takes so long
  return config;
});

const toApiError = (error) => {
  if (error.response) {
    const { status, data } = error.response;
    // 500 and more is the server's own mistake. Its words ("Server error") do not help the user, and a
    // server that is just starting answers with a web page and no words at all. Never show a code.
    if (status >= 500) return new ApiError(status, 'Something went wrong on the server. Please try again in a minute.');
    // Any other error status: the server says what is wrong.
    return new ApiError(status, data?.message || 'This did not work. Please try again.', data?.errors);
  }
  if (error.code === 'ECONNABORTED') {
    return new ApiError(0, 'The server took too long to answer. Please try again.');
  }
  return new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
};

api.interceptors.response.use(
  // Pages get the server's JSON body ({ success, data }) instead of axios's wrapper.
  (response) => {
    slowWatch.end(response.config.watchId, true);
    return response.data;
  },
  (error) => {
    slowWatch.end(error.config?.watchId, Boolean(error.response));
    const apiError = toApiError(error);

    // Only 401 means "session ended". Every other error stays on the page for it to show.
    // And only for the token we STILL hold: a slow answer for an OLD token (say, an expired one checked
    // just before a new login) must not log out the new session. Found by the Step 5.5 browser check.
    const sentToken = error.config?.headers?.Authorization?.replace(/^Bearer /, '') ?? null;
    if (apiError.status === 401 && !LOGIN_URLS.includes(error.config?.url) && sentToken === readToken()) {
      clearSession();
      // A full page load also resets everything React held about the old user.
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }

    return Promise.reject(apiError);
  },
);

// Login and Register call this when they open. A sleeping server then starts while the user is still
// typing, and not only after the press on "Log in". The answer does not matter.
export const wakeServer = async () => {
  try {
    await api.get(new URL('/health', import.meta.env.VITE_API_URL).href);
  } catch {
    // The form shows its own message when it is sent.
  }
};

export default api;
