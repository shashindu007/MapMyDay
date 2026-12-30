// MapMyDay · client/src/components/settings/ProfilePart.jsx
// Settings, Profile: photo, name, email, bio, phone, location, and the switch for the streak.
// Steps 5.5, UI-12, UI-15 · docs/design/UI-15-settings-and-states.md

import { useId, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import useSettingsForm from '../../hooks/useSettingsForm';
import { useStreakShown } from '../../hooks/useStreak';
import Button from '../common/Button';
import Input from '../common/Input';
import PhotoField from './PhotoField';
import Toggle from './Toggle';

const PROFILE_FIELDS = ['name', 'email', 'bio', 'phone', 'location'];

function ProfileForm({ onChanged }) {
  const { user, updateProfile } = useAuth();
  const bioId = useId();
  const [form, setForm] = useState(() => Object.fromEntries(PROFILE_FIELDS.map((f) => [f, user[f] ?? ''])));
  // Send only what changed: less to check, and nothing is written twice.
  const changes = Object.fromEntries(PROFILE_FIELDS.filter((f) => form[f].trim() !== (user[f] ?? '')).map((f) => [f, form[f].trim()]));
  const isChanged = Object.keys(changes).length > 0;
  const { formRef, saving, errors, save, pushToast } = useSettingsForm(isChanged, onChanged);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isChanged) {
      pushToast('Nothing has changed', 'info');
      return;
    }
    save(async () => {
      await updateProfile(changes);
      return 'Profile saved';
    });
  };

  return (
    <form className="settings-form" ref={formRef} onSubmit={handleSubmit} noValidate>
      <Input label="Name" name="name" required maxLength={100} autoComplete="name" value={form.name} onChange={update} error={errors.name} />
      <Input label="Email" name="email" type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={update} error={errors.email} />
      <div className="field">
        <label htmlFor={bioId} className="field-label">
          Bio (optional)
        </label>
        <textarea
          id={bioId}
          className="field-input"
          name="bio"
          rows={3}
          maxLength={500}
          aria-invalid={errors.bio ? true : undefined}
          aria-describedby={errors.bio ? `${bioId}-error` : undefined}
          value={form.bio}
          onChange={update}
        />
        {errors.bio && (
          <p id={`${bioId}-error`} className="field-error">
            {errors.bio}
          </p>
        )}
      </div>
      <Input label="Phone (optional)" name="phone" type="tel" maxLength={30} autoComplete="tel" value={form.phone} onChange={update} error={errors.phone} />
      <Input label="Location (optional)" name="location" maxLength={100} value={form.location} onChange={update} error={errors.location} />
      <div>
        <Button type="submit" aria-disabled={saving}>
          {saving ? 'Saving…' : 'Save profile'}
        </Button>
      </div>
    </form>
  );
}

// UI-12: some people do not like to be counted. One switch, and it is gone from every page. It has no
// Save button, because it changes at once and only this browser knows it.
function StreakCard() {
  const [shown, setShown] = useStreakShown();
  return (
    <section className="card settings-card" aria-labelledby="streak-title">
      <h2 id="streak-title">Streak and stamps</h2>
      <Toggle
        label="Show my days on course and my stamp book"
        checked={shown}
        onChange={setShown}
        hint="This changes at once, in this browser only. Nothing is deleted when it is off."
      />
    </section>
  );
}

export default function ProfilePart({ onChanged }) {
  return (
    <>
      <section className="card settings-card" aria-labelledby="profile-title">
        <h2 id="profile-title">Profile</h2>
        <PhotoField />
        <ProfileForm onChanged={onChanged} />
      </section>
      <StreakCard />
    </>
  );
}
