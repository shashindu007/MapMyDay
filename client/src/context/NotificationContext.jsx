// MapMyDay · client/src/context/NotificationContext.jsx
// Mounts useNotificationEngine once, above the routes.
// Step 4.7 · Week 4 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import useNotificationEngine, { notificationSupport } from '../hooks/useNotificationEngine';

const NotificationContext = createContext(null);

// Once, above every page (like the focus timer), so reminders arrive on whatever page is open.
export function NotificationProvider({ children }) {
  const { sent, upcoming, prefs } = useNotificationEngine();
  const [permission, setPermission] = useState(notificationSupport); // 'default', 'granted', 'denied' or 'unsupported'

  // The browser shows its "Allow notifications?" prompt only after a click. Asking on page load is
  // blocked (and annoying), so Settings calls this from the switch's click.
  const requestPermission = useCallback(async () => {
    if (notificationSupport() === 'unsupported') return 'unsupported';
    const answer = await Notification.requestPermission();
    setPermission(answer);
    return answer;
  }, []);

  const value = useMemo(() => ({ sent, upcoming, prefs, permission, requestPermission }), [sent, upcoming, prefs, permission, requestPermission]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => {
  const value = useContext(NotificationContext);
  if (!value) throw new Error('useNotifications must be used inside <NotificationProvider>');
  return value;
};
