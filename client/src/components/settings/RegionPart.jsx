// MapMyDay · client/src/components/settings/RegionPart.jsx
// Settings, Region: the timezone (every "today" follows it) and the currency of the Wallet.
// Step 5.5, UI-15 · docs/design/UI-15-settings-and-states.md

import { useId, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import useSettingsForm from '../../hooks/useSettingsForm';
import { deviceTimezone, timezoneList, wallTime } from '../../utils/dates';
import { CURRENCIES, DEFAULT_CURRENCY, currencyName } from '../../utils/money';
import Button from '../common/Button';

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

export default function RegionPart({ onChanged }) {
  const { user, updateProfile } = useAuth();
  const device = deviceTimezone();
  const zones = useMemo(() => timezoneList(), []);
  // Guide Step 5.5: "offer the browser's timezone as the default". A user still on the server's
  // default (UTC) while this device says otherwise gets the device's zone already chosen; Save keeps it.
  const suggested = user.timezone === 'UTC' && device && device !== 'UTC';
  const [timezone, setTimezone] = useState(suggested ? device : user.timezone);
  const [currency, setCurrency] = useState(user.currency ?? DEFAULT_CURRENCY);
  const changes = {};
  if (timezone !== user.timezone) changes.timezone = timezone;
  if (currency !== (user.currency ?? DEFAULT_CURRENCY)) changes.currency = currency;
  const isChanged = Object.keys(changes).length > 0;
  // The zone that was only suggested is not something the user forgot to save.
  const isSuggestion = suggested && timezone === device && !changes.currency;
  const { formRef, saving, errors, save, pushToast } = useSettingsForm(isChanged && !isSuggestion, onChanged);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isChanged) {
      pushToast('Nothing has changed', 'info');
      return;
    }
    // The currency is refused while the Wallet has expenses or budgets: the message says so.
    save(async () => {
      await updateProfile(changes);
      return changes.timezone ? `Saved. Your days now follow ${changes.timezone}.` : 'Saved';
    });
  };

  // "23:41 on 28 Nov": what "now" is in the chosen zone, so the choice can be checked at a glance.
  const there = wallTime(timezone);
  const timeHint = `Time there now: ${there.slice(11)} on ${there.slice(0, 10)}.`;

  return (
    <form className="card settings-card" ref={formRef} onSubmit={handleSubmit} noValidate aria-labelledby="region-title">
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
        <Button type="submit" aria-disabled={saving}>
          {saving ? 'Saving…' : 'Save timezone and currency'}
        </Button>
      </div>
    </form>
  );
}
