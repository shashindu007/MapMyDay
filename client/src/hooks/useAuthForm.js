// MapMyDay · client/src/hooks/useAuthForm.js
// What Login and Register share: the text in the boxes, sending it once, and what to do after an error.
// UI-06 · docs/design/UI-06-login-and-register.md

import { useRef, useState } from 'react';

// initial: { email: '', ... }, one entry for each box, with the box's name.
// send(form): the request. fieldFor(error): the box to go to when the server names none.
//
// After a success there is nothing to do here: the user is logged in, and PublicOnly in App.jsx
// opens the right page.
export default function useAuthForm(initial, { send, fieldFor }) {
  const formRef = useRef(null);
  const [form, setForm] = useState(initial);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault(); // stay on this page: the browser must not reload it
    // The button is not disabled while sending: a disabled button loses the keyboard focus. So a
    // second press is stopped here.
    if (submitting) return;
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      await send(form);
    } catch (err) {
      const fields = err.fields || {};
      setError(err.message);
      setFieldErrors(fields);
      setSubmitting(false);
      // To the box that needs a change, with its text selected: type, and it is replaced.
      const name = Object.keys(initial).find((key) => fields[key]) ?? fieldFor(err);
      if (name) formRef.current?.elements[name].select();
    }
  };

  return { form, update, submitting, error, fieldErrors, formProps: { ref: formRef, onSubmit: handleSubmit } };
}
