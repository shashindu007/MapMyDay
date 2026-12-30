// MapMyDay · client/src/components/settings/RemindersPart.jsx
// Settings, Reminders: which ones, the morning summary, quiet hours, and browser notifications.
// Step 4.7, UI-15 · docs/design/UI-15-settings-and-states.md

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { mergePrefs } from '../../hooks/useNotificationEngine';
import useSettingsForm from '../../hooks/useSettingsForm';
import Button from '../common/Button';
import Input from '../common/Input';
import Toggle from './Toggle';

const PERMISSION_TEXT = {
  granted: 'This browser allows notifications.',
  denied: 'This browser blocks notifications for MapMyDay. Allow them in the browser’s site settings to use this.',
  unsupported: 'This browser cannot show notifications.',
  default: 'The browser will ask for permission when you switch this on.',
};

export default function RemindersPart({ onChanged }) {
  const { user, updateProfile } = useAuth();
  const { permission, requestPermission } = useNotifications();
  const [form, setForm] = useState(() => mergePrefs(user.notification_preferences));
  const next = { ...form, lead_minutes: Number(form.lead_minutes) }; // the box gives a text
  const isChanged = JSON.stringify(next) !== JSON.stringify(mergePrefs(user.notification_preferences));
  const { formRef, saving, errors, save, pushToast } = useSettingsForm(isChanged, onChanged);

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const setQuiet = (name, value) => setForm((f) => ({ ...f, quiet_hours: { ...f.quiet_hours, [name]: value } }));

  // The ONLY place that asks the browser for permission: a click on this switch.
  const setBrowserPush = async (on) => {
    if (!on) return set('browser_push', false);
    const answer = permission === 'granted' ? 'granted' : await requestPermission();
    if (answer === 'granted') set('browser_push', true);
    else pushToast('Browser notifications were not allowed, so this stays off.', 'error');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isChanged) {
      pushToast('Nothing has changed', 'info');
      return;
    }
    save(async () => {
      await updateProfile({ notification_preferences: next });
      return 'Reminders saved';
    });
  };

  const off = !form.enabled;
  const np = 'notification_preferences';

  return (
    <form className="card settings-card" ref={formRef} onSubmit={handleSubmit} noValidate aria-labelledby="reminders-title">
      <h2 id="reminders-title">Reminders</h2>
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

      <Button type="submit" aria-disabled={saving}>
        {saving ? 'Saving…' : 'Save reminders'}
      </Button>
    </form>
  );
}
