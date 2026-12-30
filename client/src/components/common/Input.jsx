// MapMyDay · client/src/components/common/Input.jsx
// A labelled input that uses only theme variables.
// Steps 2.2, UI-06 · Week 2 · docs/FILE-STRUCTURE.md

import { useId } from 'react';

// Every input gets a real <label>, so a click on the text focuses it and a screen reader reads it.
// error: a message shown under the input and linked to it with aria-describedby.
// end: a small button inside the box, at its end (see PasswordInput.jsx).
export default function Input({ label, error, end, id, className = '', ...props }) {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = `${inputId}-error`;

  const input = (
    <input
      id={inputId}
      className="field-input"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      {...props}
    />
  );

  return (
    <div className={`field ${className}`.trim()}>
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      {end ? (
        <div className="field-box">
          {input}
          {end}
        </div>
      ) : (
        input
      )}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
