// MapMyDay · client/src/context/FocusContext.jsx
// Mounts useFocusEngine once, above the routes.
// Step 4.1 · Week 4 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext } from 'react';
import useFocusEngine from '../hooks/useFocusEngine';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const FocusContext = createContext(null);

// Why a provider above the routes? A component lives only while its page is open. If the timer
// lived inside the Today page, opening the Week page would end it. Up here it lives as long as
// the user is logged in, and every page (the top bar too) reads the same one timer.
export function FocusProvider({ children }) {
  const { user } = useAuth();
  const { pushToast } = useToast();

  const onTimeUp = useCallback(
    (timer) => pushToast(`Time is up: ${timer.title}. Well done!`, 'success'),
    [pushToast],
  );
  const engine = useFocusEngine(user.id, { onTimeUp });

  return <FocusContext.Provider value={engine}>{children}</FocusContext.Provider>;
}

// Only the small pieces that show the timer should call this: the value changes every second
// while it runs, and every component that reads it draws again each time.
export const useFocus = () => {
  const value = useContext(FocusContext);
  if (!value) throw new Error('useFocus must be used inside <FocusProvider>');
  return value;
};
