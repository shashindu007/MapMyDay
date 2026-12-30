// MapMyDay · client/src/components/common/Icon.jsx
// Our own icon set, drawn like the symbols in a map's key. And the logo.
// UI-02 · docs/design/UI-02-icons-and-logo.md

// Every icon is drawn on a 24 x 24 grid with a 2 px line, square ends and sharp corners. A few have
// one solid part (class "fill"), as map symbols do. They take the colour of the text around them.
const SHAPES = {
  // a checkpoint flag on its pole
  today: (
    <>
      <path d="M6 22V3" />
      <path d="M6 4h13v10H6" />
      <path className="fill" d="M19 4v10H6z" />
    </>
  ),
  calendar: (
    <>
      <path d="M3 5h18v16H3zM3 10h18M8 2v5M16 2v5" />
      <path className="fill" d="M13 14h4v4h-4z" />
    </>
  ),
  // seven days as a row of marks, one taller
  week: (
    <>
      <path d="M2 20h20" />
      <path d="M4 16v-4M8 16V9M12 16V4M16 16v-6M20 16v-3" />
    </>
  ),
  tasks: <path d="M3 6l2 2 3-4M3 13l2 2 3-4M3 20l2 2 3-4M12 6h9M12 13h9M12 20h9" />,
  // a loop trail that comes back to its start
  routines: (
    <>
      <path d="M12 20a8 8 0 1 1 8-8" />
      <path d="M16 9l4 4 3-4" />
      <circle className="fill" cx="12" cy="20" r="2" />
    </>
  ),
  wallet: (
    <>
      <path d="M3 7V4h14v3M3 7h18v13H3z" />
      <path className="fill" d="M15 11h6v5h-6z" />
    </>
  ),
  // contour lines of a hill
  insights: (
    <>
      <path d="M2 20C5 20 6 4 12 4s7 16 10 16" />
      <path d="M7 20c2 0 2-9 5-9s3 9 5 9" />
    </>
  ),
  focus: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path className="fill" d="M12 5l3 7-3 7-3-7z" />
    </>
  ),
  bell: (
    <>
      <path d="M5 17V11a7 7 0 0 1 14 0v6M3 17h18" />
      <path className="fill" d="M9 20h6v2H9z" />
    </>
  ),
  plus: <path d="M12 4v16M4 12h16" />,
  search: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M15 15l6 6" />
    </>
  ),
  trash: <path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" />,
  close: <path d="M5 5l14 14M19 5L5 19" />,
  check: <path d="M4 13l5 5L20 6" />,
  left: <path d="M15 4l-8 8 8 8" />,
  right: <path d="M9 4l8 8-8 8" />,
  up: <path d="M4 15l8-8 8 8" />,
  more: <path d="M3 6h18M3 12h18M3 18h12" />,
  settings: (
    <>
      <path d="M3 7h18M3 17h18" />
      <path className="fill" d="M7 4h4v6H7zM14 14h4v6h-4z" />
    </>
  ),
  sun: (
    <>
      <circle className="fill" cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </>
  ),
  night: <path className="fill" d="M14 3a9 9 0 1 0 7 13A8 8 0 0 1 14 3z" />,
  logout: <path d="M10 4H4v16h6M9 12h12M16 7l5 5-5 5" />,
};

// Decoration only: the words next to an icon (or the button's aria-label) say what it means.
export default function Icon({ name, size = 20 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {SHAPES[name]}
    </svg>
  );
}

// The logo: a route that starts, climbs two hills as an M, and ends at the finish. Same drawing as favicon.svg.
export function Logo({ size = 36 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect className="logo-paper" width="48" height="48" rx="9" />
      <path className="logo-route" d="M11 35V15l13 14 13-14v13" />
      <circle className="logo-finish" cx="37" cy="34" r="4.5" />
      <circle className="logo-start" cx="11" cy="36" r="3.5" />
    </svg>
  );
}
