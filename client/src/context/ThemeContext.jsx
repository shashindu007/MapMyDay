// MapMyDay · client/src/context/ThemeContext.jsx
// Light and dark theme: sets data-theme on <html> and remembers the choice.
// Steps 2.2, UI-01 · Week 2 · docs/FILE-STRUCTURE.md

import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'theme';

const ThemeContext = createContext(null);

// A saved choice wins. With none, follow the computer's own light or dark setting.
const readStartTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // localStorage can throw (blocked storage, some private windows). Fall back below.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readStartTheme);

  // Every colour in tokens.css switches on this one attribute. public/theme.js already set it once
  // before the first paint; from here on React keeps it right. The browser's own bar follows too.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const page = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', page);
  }, [theme]);

  // Save only a real click, so a user who never chooses keeps following the computer.
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The theme still changes; it is just not remembered after a refresh.
    }
  };

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
};
