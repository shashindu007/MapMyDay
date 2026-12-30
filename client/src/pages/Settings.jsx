// MapMyDay · client/src/pages/Settings.jsx
// Profile, photo, timezone, currency, notifications (asks browser permission on switch-on), password, streak.
// Steps 4.7, 5.5, UI-12 · Weeks 4, 5 · docs/FILE-STRUCTURE.md

import { useEffect, useId, useMemo, useState } from 'react';
import * as authApi from '../api/auth';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import PasswordInput from '../components/common/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import { mergePrefs } from '../hooks/useNotificationEngine';
import { useStreakShown } from '../hooks/useStreak';
import { deviceTimezone, timezoneList, wallTime } from '../utils/dates';
import { formatKb, shrinkPhoto } from '../utils/image';
import { CURRENCIES, DEFAULT_CURRENCY, currencyName } from '../utils/money';

// A labelled <select>. options: [[value, text], ...]
function SelectField({ label, options, hint, error, ...props }) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <select id={id} className="field-input" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? noteId : undefined} {...props}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      {error ? (
        <p id={noteId} className="field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={noteId} className="settings-hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

// ---------- Photo ----------

// The photo is NOT in `user` (too big to carry on every request): it is asked for once, here.
function PhotoField() {
  const { user, savePhoto, removePhoto } = useAuth();
  const { pushToast } = useToast();
  const inputId = useId();
  const [photo, setPhoto] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Only when there is a photo to fetch (user.photo_updated_at is set). Once, when the page opens.
  useEffect(() => {
    if (!user.photo_updated_at) return undefined;
    let active = true;
    authApi
      .getPhoto()
      .then((data) => active && setPhoto(data.profile_image))
      .catch(() => {}); // no picture is not worth an error: the initials show instead
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once: after a save we already have the picture
  }, []);

  const choose = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so choosing the same file again still counts as a change
    if (!file) return;
    setBusy(true);
    setError('');
    setNote('');
    try {
      // A 5 MB phone photo becomes a 256 px JPEG of a few KB, here in the browser. Only that is sent.
      const small = await shrinkPhoto(file);
      await savePhoto(small.dataUrl);
      setPhoto(small.dataUrl);
      setNote(`Saved as ${small.width} × ${small.height} px, ${formatKb(small.chars)} (the photo you chose was ${formatKb(file.size)}).`);
      pushToast('Photo saved', 'success');
    } catch (err) {
      setError(err.fields?.profile_image || err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await removePhoto();
      setPhoto('');
      setNote('');
      pushToast('Photo removed', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="settings-photo-row">
      {photo ? (
        <img className="settings-photo" src={photo} alt="Your profile photo" width={96} height={96} />
      ) : (
        <div className="settings-photo settings-photo-empty" role="img" aria-label="No profile photo yet">
          {initials}
        </div>
      )}
      <div className="settings-photo-actions">
        {/* The real file input is hidden but still focusable; the label looks like a button and
            opens it. The focus ring is drawn on the label (App.css), so a keyboard user sees it. */}
        <input id={inputId} className="visually-hidden settings-photo-input" type="file" accept="image/*" disabled={busy} onChange={choose} />
        <label htmlFor={inputId} className={`btn btn-secondary${busy ? ' is-busy' : ''}`}>
          {busy ? 'Working…' : photo ? 'Change photo' : 'Choose a photo'}
        </label>
        {photo && (
          <Button variant="secondary" onClick={remove} disabled={busy}>
            Remove photo
          </Button>
        )}
        <p className="settings-hint" aria-live="polite">
          {note || 'Any photo works: it is made small (256 px) on this device before it is sent.'}
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

// ---------- Profile ----------

const PROFILE_FIELDS = ['name', 'email', 'bio', 'phone', 'location'];

function ProfileSettings() {
  const { user, updateProfile } = useAuth();
  const { pushToast } = useToast();
  const bioId = useId();
  const [form, setForm] = useState(() => Object.fromEntries(PROFILE_FIELDS.map((f) => [f, user[f] ?? ''])));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    // Send only what changed: less to check, and nothing is written twice.
    const changes = Object.fromEntries(PROFILE_FIELDS.filter((f) => form[f].trim() !== (user[f] ?? '')).map((f) => [f, form[f].trim()]));
    if (Object.keys(changes).length === 0) {
      pushToast('Nothing has changed', 'info');
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      await updateProfile(changes);
      pushToast('Profile saved', 'success');
    } catch (err) {
      setErrors(err.fields ?? {});
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card settings-card" aria-labelledby="profile-title">
      <h2 id="profile-title">Profile</h2>
      <PhotoField />
      <form className="settings-form" onSubmit={save} noValidate>
        <Input label="Name" name="name" required maxLength={100} autoComplete="name" value={form.name} onChange={update} error={errors.name} />
        <Input label="Email" name="email" type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={update} error={errors.email} />
        <div className="field">
          <label htmlFor={bioId} className="field-label">
            Bio (optional)
          </label>
          <textarea id={bioId} className="field-input" name="bio" rows={3} maxLength={500} value={form.bio} onChange={update} />
          {errors.bio && <p className="field-error">{errors.bio}</p>}
        </div>
        <Input label="Phone (optional)" name="phone" type="tel" maxLength={30} autoComplete="tel" value={form.phone} onChange={update} error={errors.phone} />
        <Input label="Location (optional)" name="location" maxLength={100} value={form.location} onChange={update} error={errors.location} />
        <div>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </Button>
        </div>
      </form>
    </section>
  );
}

// ---------- Timezone and currency ----------

function RegionSettings() {
  const { user, updateProfile } = useAuth();
  const { pushToast } = useToast();
  const device = deviceTimezone();
  const zones = useMemo(() => timezoneList(), []);
  // Guide Step 5.5: "offer the browser's timezone as the default". A user still on the server's
  // default (UTC) while this device says otherwise gets the device's zone already chosen; Save keeps it.
  const suggested = user.timezone === 'UTC' && device && device !== 'UTC';
  const [timezone, setTimezone] = useState(suggested ? device : user.timezone);
  const [currency, setCurrency] = useState(user.currency ?? DEFAULT_CURRENCY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    const changes = {};
    if (timezone !== user.timezone) changes.timezone = timezone;
    if (currency !== (user.currency ?? DEFAULT_CURRENCY)) changes.currency = currency;
    if (Object.keys(changes).length === 0) {
      pushToast('Nothing has changed', 'info');
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      await updateProfile(changes);
      pushToast(changes.timezone ? `Saved. Your days now follow ${changes.timezone}.` : 'Saved', 'success');
    } catch (err) {
      // The currency is refused while the Wallet has expenses or budgets: the message says so.
      setErrors(err.fields ?? {});
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  // "23:41 on 28 Nov": what "now" is in the chosen zone, so the choice can be checked at a glance.
  const there = wallTime(timezone);
  const timeHint = `Time there now: ${there.slice(11)} on ${there.slice(0, 10)}.`;

  return (
    <form className="card settings-card" onSubmit={save} noValidate aria-labelledby="region-title">
      <h2 id="region-title">Timezone and currency</h2>
      {suggested && timezone === device && (
        <p className="settings-notice">
          Your account still uses <strong>UTC</strong>, but this device is in <strong>{device}</strong>, so that is chosen below. Press Save to use it.
        </p>
      )}
      <SelectField
        label="Timezone"
        value={timezone}
        onChange={(e) => setTimezone(e.target.value)}
        options={zones.map((z) => [z, z === device ? `${z} (this device)` : z])}
        hint={`"Today" and every reminder follow this zone. ${timeHint}`}
        error={errors.timezone}
      />
      {device && timezone !== device && (
        <div>
          <Button variant="secondary" onClick={() => setTimezone(device)}>
            Use this device&apos;s timezone ({device})
          </Button>
        </div>
      )}
      <SelectField
        label="Currency"
        value={currency}
        onChange={(e) => setCurrency(e.target.value)}
        options={CURRENCIES.map((c) => [c, `${c} — ${currencyName(c)}`])}
        hint="Amounts are saved in this currency, so it can only change while the Wallet has no expenses or budgets."
        error={errors.currency}
      />
      <div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save timezone and currency'}
        </Button>
      </div>
    </form>
  );
}

// ---------- Password ----------

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirm: '' };

function PasswordSettings() {
  const { changePassword } = useAuth();
  const { pushToast } = useToast();
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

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

  const save = async (e) => {
    e.preventDefault();
    const found = check();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    try {
      await changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY_PASSWORDS);
      pushToast('Password changed. You stay logged in here; every other device is logged out.', 'success');
    } catch (err) {
      // A wrong current password is a 400 with field currentPassword, never a 401: a typo must not log you out.
      setErrors(err.fields ?? {});
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card settings-card" onSubmit={save} noValidate aria-labelledby="password-title">
      <h2 id="password-title">Password</h2>
      {/* autoComplete: a password manager fills the right box, and offers to save the new one. */}
      <PasswordInput label="Current password" name="currentPassword" autoComplete="current-password" value={form.currentPassword} onChange={update} error={errors.currentPassword} />
      <PasswordInput label="New password (8 to 72 characters)" name="newPassword" autoComplete="new-password" value={form.newPassword} onChange={update} error={errors.newPassword} />
      <PasswordInput label="New password again" name="confirm" autoComplete="new-password" value={form.confirm} onChange={update} error={errors.confirm} />
      <p className="settings-hint">Changing it logs you out on every other device.</p>
      <div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Changing…' : 'Change password'}
        </Button>
      </div>
    </form>
  );
}

// A labelled on/off switch. A real checkbox, so Tab, Space and screen readers all work.
function Toggle({ label, checked, onChange, disabled, hint }) {
  return (
    <label className="settings-toggle">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <span className="settings-hint">{hint}</span>}
      </span>
    </label>
  );
}

const PERMISSION_TEXT = {
  granted: 'This browser allows notifications.',
  denied: 'This browser blocks notifications for MapMyDay. Allow them in the browser’s site settings to use this.',
  unsupported: 'This browser cannot show notifications.',
  default: 'The browser will ask for permission when you switch this on.',
};

function NotificationSettings() {
  const { user, updateProfile } = useAuth();
  const { permission, requestPermission } = useNotifications();
  const { pushToast } = useToast();
  const [form, setForm] = useState(() => mergePrefs(user.notification_preferences));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const setQuiet = (name, value) => setForm((f) => ({ ...f, quiet_hours: { ...f.quiet_hours, [name]: value } }));

  // The ONLY place that asks the browser for permission: a click on this switch.
  const setBrowserPush = async (on) => {
    if (!on) return set('browser_push', false);
    const answer = permission === 'granted' ? 'granted' : await requestPermission();
    if (answer === 'granted') set('browser_push', true);
    else pushToast('Browser notifications were not allowed, so this stays off.', 'error');
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await updateProfile({ notification_preferences: { ...form, lead_minutes: Number(form.lead_minutes) } });
      pushToast('Notification settings saved', 'success');
    } catch (err) {
      setErrors(err.fields ?? {});
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const off = !form.enabled;
  const np = 'notification_preferences';

  return (
    <form className="card settings-card" onSubmit={save} noValidate>
      <h2>Notifications</h2>
      <Toggle label="Remind me about my tasks" checked={form.enabled} onChange={(v) => set('enabled', v)} />

      <fieldset className="settings-group" disabled={off}>
        <legend className="field-label">Which reminders</legend>
        <Input
          label="Minutes before a task starts (0 for none)"
          type="number"
          min={0}
          max={120}
          value={form.lead_minutes}
          error={errors[`${np}.lead_minutes`]}
          onChange={(e) => set('lead_minutes', e.target.value)}
        />
        <Toggle label="When a task starts" checked={form.notify_on_start} onChange={(v) => set('notify_on_start', v)} />
        <Toggle label="When a task ends: “Did you finish?”" checked={form.notify_on_end} onChange={(v) => set('notify_on_end', v)} />
      </fieldset>

      <fieldset className="settings-group" disabled={off}>
        <legend className="field-label">Morning summary</legend>
        <Toggle label="Send me a summary of the day" checked={form.daily_digest} onChange={(v) => set('daily_digest', v)} />
        <Input label="At" type="time" value={form.digest_time} disabled={!form.daily_digest} error={errors[`${np}.digest_time`]} onChange={(e) => set('digest_time', e.target.value)} />
      </fieldset>

      <fieldset className="settings-group" disabled={off}>
        <legend className="field-label">Quiet hours</legend>
        <Toggle label="Show nothing during quiet hours" checked={form.quiet_hours.enabled} onChange={(v) => setQuiet('enabled', v)} />
        <div className="settings-row">
          <Input label="From" type="time" value={form.quiet_hours.start} disabled={!form.quiet_hours.enabled} error={errors[`${np}.quiet_hours.start`]} onChange={(e) => setQuiet('start', e.target.value)} />
          <Input label="To" type="time" value={form.quiet_hours.end} disabled={!form.quiet_hours.enabled} error={errors[`${np}.quiet_hours.end`]} onChange={(e) => setQuiet('end', e.target.value)} />
        </div>
      </fieldset>

      <fieldset className="settings-group" disabled={off}>
        <legend className="field-label">Where</legend>
        <p className="page-note">Reminders always show inside the app.</p>
        <Toggle
          label="Also as browser notifications (when the tab is in the background)"
          checked={form.browser_push}
          disabled={permission === 'unsupported' || permission === 'denied'}
          onChange={setBrowserPush}
          hint={PERMISSION_TEXT[permission]}
        />
      </fieldset>

      <Button type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save notification settings'}
      </Button>
    </form>
  );
}

// ---------- Streak and stamps (UI-12) ----------

// Some people do not like to be counted. One switch, and it is gone from every page.
function StreakSettings() {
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

export default function Settings() {
  return (
    <section className="page">
      <h1>Settings</h1>
      <p className="page-note">Each part is saved on its own.</p>
      <div className="settings-grid">
        <ProfileSettings />
        <RegionSettings />
        <NotificationSettings />
        <PasswordSettings />
        <StreakSettings />
      </div>
    </section>
  );
}
