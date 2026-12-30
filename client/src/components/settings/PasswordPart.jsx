// MapMyDay · client/src/components/settings/PasswordPart.jsx
// Settings, Password: change it. Every other device is logged out then.
// Step 5.5, UI-15 · docs/design/UI-15-settings-and-states.md

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import useSettingsForm from '../../hooks/useSettingsForm';
import Button from '../common/Button';
import PasswordInput from '../common/PasswordInput';

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirm: '' };

export default function PasswordPart({ onChanged }) {
  const { changePassword } = useAuth();
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const isChanged = Object.values(form).some(Boolean);
  const { formRef, saving, errors, setErrors, save } = useSettingsForm(isChanged, onChanged);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // The same rules as the server (authRoutes.js), checked here first for a quick answer.
  // bcrypt reads only the first 72 BYTES, and one letter like "é" can be 2 bytes.
  const check = () => {
    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Current password is required';
    const bytes = new TextEncoder().encode(form.newPassword).length;
    if (form.newPassword.length < 8 || bytes > 72) found.newPassword = 'Password must be 8 to 72 characters';
    else if (form.newPassword === form.currentPassword) found.newPassword = 'New password must be different';
    if (form.confirm !== form.newPassword) found.confirm = 'The two new passwords are not the same';
    return found;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = check();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    // A wrong current password is a 400 with field currentPassword, never a 401: a typo must not log you out.
    save(async () => {
      await changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY_PASSWORDS);
      return 'Password changed. You stay logged in here; every other device is logged out.';
    });
  };

  return (
    <form className="card settings-card" ref={formRef} onSubmit={handleSubmit} noValidate aria-labelledby="password-title">
      <h2 id="password-title">Password</h2>
      {/* autoComplete: a password manager fills the right box, and offers to save the new one. */}
      <PasswordInput label="Current password" name="currentPassword" autoComplete="current-password" value={form.currentPassword} onChange={update} error={errors.currentPassword} />
      <PasswordInput label="New password (8 to 72 characters)" name="newPassword" autoComplete="new-password" value={form.newPassword} onChange={update} error={errors.newPassword} />
      <PasswordInput label="New password again" name="confirm" autoComplete="new-password" value={form.confirm} onChange={update} error={errors.confirm} />
      <p className="settings-hint">Changing it logs you out on every other device.</p>
      <div>
        <Button type="submit" aria-disabled={saving}>
          {saving ? 'Changing…' : 'Change password'}
        </Button>
      </div>
    </form>
  );
}
