// MapMyDay · client/src/context/AuthContext.jsx
// user, loading, login, register, logout, updateProfile. Checks the token with /auth/me on start.
// Step 2.4 · Week 2 · docs/FILE-STRUCTURE.md

import { createContext, useContext, useEffect, useState } from 'react';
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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only wait when there is a token to check. Otherwise we already know: nobody is logged in.
  const [loading, setLoading] = useState(() => Boolean(readToken()));

  // On start, ask the server whether the saved token is still good.
  useEffect(() => {
    if (!readToken()) return undefined;
    let active = true; // StrictMode runs this twice in development; only the last run may set state

    authApi
      .me()
      .then(({ user: freshUser }) => {
        if (!active) return;
        setUser(freshUser);
        saveUser(freshUser);
      })
      .catch((error) => {
        if (!active) return;
        // 401: the token is old, changed or cancelled. The API client already cleared it and moves to /login.
        // Any other error (server asleep, no internet) is not "logged out": keep the user we saved last time.
        setUser(error.status === 401 ? null : readSavedUser());
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Login, register and a password change all answer { user, token }.
  const startSession = ({ user: newUser, token }) => {
    saveToken(token);
    saveUser(newUser);
    setUser(newUser);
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
      await authApi.logout();
    } catch {
      // Offline or already logged out: the local session still ends below.
    }
    clearSession();
    setUser(null);
  };

  const value = { user, loading, login, register, logout, updateProfile, savePhoto, removePhoto, changePassword };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
};
