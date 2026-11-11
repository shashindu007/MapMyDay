// MapMyDay · client/src/components/common/Spinner.jsx
// Loading indicator shown by ProtectedRoute while /auth/me runs. Uses only theme variables.
// Step 2.5 · Week 2 · docs/FILE-STRUCTURE.md

// role="status": a screen reader says "Loading" without the user having to find the spinner.
// The circle is only decoration, so the words are in a hidden <span> for screen readers.
export default function Spinner({ label = 'Loading…' }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
    </div>
  );
}
