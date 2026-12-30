// MapMyDay · client/src/components/common/PasswordInput.jsx
// A password box with a Show button, so a typing mistake can be seen.
// UI-06 · docs/design/UI-06-login-and-register.md

import { useState } from 'react';
import Input from './Input';

// hide: always dots, whatever the button says. For while the form is sent: a password manager only
// offers to save what is in a real password box.
export default function PasswordInput({ hide = false, ...props }) {
  const [shown, setShown] = useState(false);
  const isText = shown && !hide;
  return (
    <Input
      {...props}
      type={isText ? 'text' : 'password'}
      // While it is shown it is a text box: no spell check (some browsers send the text away for it)
      // and no capital letter that the user did not type.
      spellCheck={false}
      autoCapitalize="none"
      end={
        // The name changes with what it does: "Show password", "Hide password".
        <button type="button" className="field-end" onClick={() => setShown(!shown)}>
          {shown ? 'Hide' : 'Show'}
          <span className="visually-hidden"> password</span>
        </button>
      }
    />
  );
}
