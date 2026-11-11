// MapMyDay · client/src/components/common/ConfirmDialog.jsx
// 'Are you sure?' dialog. Closes on Escape and returns focus.
// Step 2.9 · Week 2 · docs/FILE-STRUCTURE.md

import { useEffect, useId, useRef } from 'react';
import Button from './Button';

// Built on the browser's own <dialog>. Opened with showModal(), it already does the hard parts:
// it keeps Tab inside the dialog, dims the page behind it, listens for Escape,
// and on close gives the focus back to the button that opened it.
//
// open: true shows it. busy: true while the confirmed action is running.
// onConfirm and onCancel: the page decides what happens; this component only asks.
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  busyLabel = 'Working…',
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const messageId = useId();

  // React state says if it should be open; this makes the real dialog agree.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Escape fires "cancel". We stop the browser from closing the dialog by itself and tell the page,
  // so the page's state stays the one source of truth. While busy, Escape does nothing.
  const handleCancel = (e) => {
    e.preventDefault();
    if (!busy) onCancel();
  };

  return (
    <dialog ref={dialogRef} className="confirm" aria-labelledby={titleId} aria-describedby={messageId} onCancel={handleCancel}>
      <h2 id={titleId} className="confirm-title">
        {title}
      </h2>
      <p id={messageId} className="confirm-message">
        {message}
      </p>
      <div className="confirm-actions">
        {/* Cancel comes first, so it gets the focus when the dialog opens: Enter by mistake does no harm. */}
        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant="danger" disabled={busy} onClick={onConfirm}>
          {busy ? busyLabel : confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
