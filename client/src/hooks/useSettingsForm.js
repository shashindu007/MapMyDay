// MapMyDay · client/src/hooks/useSettingsForm.js
// What the forms of the Settings page share: one save at a time, the messages, and where the focus goes.
// UI-15 · docs/design/UI-15-settings-and-states.md

import { useEffect, useRef, useState } from 'react';
import { useToast } from '../context/ToastContext';

// isChanged    something in the form is not saved yet
// onChanged    (isChanged) tells the page, because the other parts can hide this one
//
// Gives back:
//   save(send)   send() does the request and gives back the words for the message
//   errors       { field: message } from the server or from setErrors
export default function useSettingsForm(isChanged, onChanged) {
  const { pushToast } = useToast();
  const formRef = useRef(null);
  const isSending = useRef(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    onChanged(isChanged);
  }, [isChanged, onChanged]);

  // To the first box that needs a change.
  useEffect(() => {
    if (Object.keys(errors).length > 0) formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [errors]);

  // The button is not disabled while saving, because a disabled button loses the keyboard focus. So a
  // second press is stopped here. A ref, because it changes at once and not with the next render.
  const save = async (send) => {
    if (isSending.current) return;
    isSending.current = true;
    setSaving(true);
    setErrors({});
    try {
      pushToast(await send(), 'success');
    } catch (err) {
      setErrors(err.fields ?? {});
      pushToast(err.message, 'error');
    } finally {
      isSending.current = false;
      setSaving(false);
    }
  };

  return { formRef, saving, errors, setErrors, save, pushToast };
}
