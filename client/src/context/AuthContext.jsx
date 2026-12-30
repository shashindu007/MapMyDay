// MapMyDay · client/src/context/AuthContext.jsx
// user, loading, error, login, register, logout, updateProfile. Checks the token with /auth/me on start.
// Steps 2.4, UI-15 · Week 2 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as authApi from '../api/auth';
import { TOKEN_KEY, USER_KEY, clearSession, readToken } from '../api/client';
import { deviceTimezone } from '../utils/dates';

const AuthContext = createContext(null);

// localStorage can throw (blocked storage, some private windows), so every use is wrapped.
const saveToken = (token) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Still logged in until the tab closes; just not after a refresh.
  }
};

const saveUser = (user) => {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Only a cache, so losing it is fine.
  }
};

const readSavedUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
};

// The browser knows the user's timezone, so a new account starts with the right one
// (deviceTimezone in utils/dates.js; undefined means the server uses UTC).
const browserTimezone = deviceTimezone;

// Log out does not wait longer than this for a sleeping server. The request is on its way by then.
const LOGOUT_WAIT_MS = 3000;

export function AuthProvider({ children }) {
  // Start with the user this browser saved last time, so the page is there at once and not after the
  // answer of a server that may be asleep. A token that is no longer good gets a 401 on the first
  // request, and that opens Login (api/client.js).
  const [user, setUser] = useState(() => (readToken() ? readSavedUser() : null));
  // True while the saved token is checked. Until then `user` can be old: Settings waits for the new one,
  // or it would write old values over newer ones from another device.
  const [loading, setLoading] = useState(() => Boolean(readToken()));
  const [error, setError] = useState(''); // why the user could not be loaded; the saved one is still used

  // Ask the server whether the saved token is still good, and for the newest user.
  const checkSession = useCallback(async () => {
    const token = readToken();
    if (!token) return;
    try {
      const { user: freshUser } = await authApi.me();
      // The answer can take a minute. By then the user may have logged out, or in with another account.
      if (readToken() !== token) return;
      setUser(freshUser);
      saveUser(freshUser);
      setError('');
    } catch (err) {
      const tokenNow = readToken();
      if (tokenNow && tokenNow !== token) return; // somebody logged in meanwhile: this is about the old session
      // 401: the token is old, changed or cancelled. The API client already cleared it and moves to /login.
      // Any other error (server asleep, no internet) is not "logged out": the saved user stays.
      if (err.status === 401) setUser(null);
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Login, register and a password change all answer { user, token }.
  const startSession = ({ user: newUser, token }) => {
    saveToken(token);
    saveUser(newUser);
    setUser(newUser);
    setError(''); // this user comes from the server, so there is nothing left to check
    setLoading(false);
    return newUser;
  };

  const login = (email, password) => authApi.login({ email, password }).then(startSession);

  const register = ({ name, email, password }) =>
    authApi.register({ name, email, password, timezone: browserTimezone() }).then(startSession);

  // Every answer that sends back the user ends here, so the page, the top bar and the saved copy agree.
  const keepUser = ({ user: updated }) => {
    saveUser(updated);
    setUser(updated);
    return updated;
  };

  const updateProfile = (fields) => authApi.updateProfile(fields).then(keepUser);

  // Step 5.5: the photo itself is never in `user` (it is too big to carry everywhere). user.photo_updated_at
  // says whether there is one; the Settings page asks for the picture with authApi.getPhoto().
  const savePhoto = (dataUrl) => authApi.savePhoto(dataUrl).then(keepUser);
  const removePhoto = () => authApi.deletePhoto().then(keepUser);

  const changePassword = (currentPassword, newPassword) =>
    authApi.changePassword({ currentPassword, newPassword }).then(startSession);

  // The server cancels the token (on every device). Log out here even if that call fails.
  const logout = async () => {
    try {
      await Promise.race([authApi.logout(), new Promise((resolve) => setTimeout(resolve, LOGOUT_WAIT_MS))]);
    } catch {
      // Offline or already logged out: the local session still ends below.
    }
    clearSession();
    setUser(null);
    setError('');
    setLoading(false); // the check of this session may still be waiting for a sleeping server
  };

  const value = { user, loading, error, checkSession, login, register, logout, updateProfile, savePhoto, removePhoto, changePassword };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
};
