// MapMyDay · client/src/pages/Settings.jsx
// Profile, photo, timezone, currency, notifications (asks browser permission on switch-on), password.
// Steps 4.7, 5.5 · Weeks 4, 5 · docs/FILE-STRUCTURE.md

import { useState } from 'react';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import { mergePrefs } from '../hooks/useNotificationEngine';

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

export default function Settings() {
  return (
    <section className="page">
      <h1>Settings</h1>
      <p className="page-note">Profile, photo, timezone, currency and password come in Step 5.5.</p>
      <NotificationSettings />
    </section>
  );
}
