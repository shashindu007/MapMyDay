// MapMyDay · client/src/hooks/useSlowServer.js
// The words to show when the user waits long for the server, or '' when nobody waits.
// UI-15 · docs/design/UI-15-settings-and-states.md

import { useSyncExternalStore } from 'react';
import { slowWatch } from '../api/slowServer';

export default function useSlowServer() {
  return useSyncExternalStore(slowWatch.subscribe, slowWatch.getWords);
}
