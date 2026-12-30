// MapMyDay · client/src/components/settings/Toggle.jsx
// A labelled on/off switch.
// Step 4.7, UI-15 · docs/FILE-STRUCTURE.md

// A real checkbox, so Tab, Space and screen readers all work.
export default function Toggle({ label, checked, onChange, disabled, hint }) {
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
