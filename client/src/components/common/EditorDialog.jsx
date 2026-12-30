// MapMyDay · client/src/components/common/EditorDialog.jsx
// The panel for a form that takes a while to fill in: it asks before typed work is thrown away.
// UI-10 · docs/design/UI-10-routines-and-planner.md

import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from './ConfirmDialog';

// open: true shows it. busy: true while saving, then it cannot be closed.
// changed: something was typed that is not saved. Then Cancel and Escape ask first.
// question: what the dialog asks. onClose: the page closes it.
// children(leave): the content. leave() is what a Cancel button calls.
// All other props go to the <dialog>. It stays in the page while closed, with no content.
export default function EditorDialog({ open, busy, changed, question, onClose, children, ...props }) {
  const ref = useRef(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open) {
      if (dialog.open) dialog.close();
      setAsking(false);
    }
  }, [open]);

  const leave = () => {
    if (busy) return;
    if (changed) setAsking(true);
    else onClose();
  };

  return (
    <>
      <dialog
        ref={ref}
        className="editor"
        onCancel={(e) => {
          e.preventDefault(); // the page decides, not the browser
          leave();
        }}
        // Some browsers close a dialog on the second Escape whatever the page says. Then the page must
        // know, or it could not open this panel again.
        onClose={() => open && onClose()}
        {...props}
      >
        {open && children(leave)}
      </dialog>
      <ConfirmDialog
        open={asking}
        title="Leave without saving?"
        message={question}
        confirmLabel="Leave"
        cancelLabel="Stay here"
        onConfirm={onClose}
        onCancel={() => setAsking(false)}
      />
    </>
  );
}
