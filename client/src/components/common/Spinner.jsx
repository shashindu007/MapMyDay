// MapMyDay · client/src/components/common/Spinner.jsx
// The compass needle while something loads, alone or over the empty frame of the page.
// Steps 2.5, 6.5, UI-15 · Week 2 · docs/design/UI-15-settings-and-states.md

import useSlowServer from '../../hooks/useSlowServer';

// role="status": a screen reader says "Loading" without the user having to find the spinner.
// The needle is only decoration, so the words are in a hidden <span> for screen readers. After five
// seconds there are words for everybody: the free server sleeps, and nobody can guess that.
//
// children: <Blank> panels where the content will be. Then nothing jumps when it comes.
// quiet: no words here. For a needle that can be below the edge of a phone: the words are then in the
//        note at the bottom of the screen (ToastContext), where they are always seen.
export default function Spinner({ label = 'Loading…', quiet = false, children }) {
  const slow = useSlowServer();
  const needle = (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
      {slow && !quiet && <p className="spinner-words">{slow}</p>}
    </div>
  );
  if (!children) return needle;
  return (
    <div className="loading">
      {needle}
      <div className="loading-frame" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

// An empty panel that keeps the place of a panel to come. rem: about how tall that one is.
export function Blank({ rem, className = '' }) {
  return <div className={`card blank ${className}`.trim()} style={{ minHeight: `${rem}rem` }} />;
}
