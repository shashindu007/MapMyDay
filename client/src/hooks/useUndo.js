// MapMyDay · client/src/hooks/useUndo.js
// A message with an Undo button. If the Undo itself fails, the message offers to try again.
// UI-13 · docs/design/UI-13-wallet.md

import { useCallback } from 'react';
import { useToast } from '../context/ToastContext';

// offerUndo('Expense deleted', () => restore(), 'The expense is back')
export default function useUndo() {
  const { pushToast } = useToast();
  return useCallback(
    (message, undo, done) => {
      // Two presses at the same moment must not bring back two expenses.
      let isRunning = false;
      const run = async () => {
        if (isRunning) return;
        isRunning = true;
        try {
          await undo();
          pushToast(done, 'success');
        } catch (err) {
          isRunning = false;
          // Without this, one lost connection would make the delete final.
          pushToast(`Undo did not work. ${err.message}`, 'error', { label: 'Try again', onClick: run });
        }
      };
      pushToast(message, 'success', { label: 'Undo', onClick: run });
    },
    [pushToast],
  );
}
