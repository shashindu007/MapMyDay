// MapMyDay · client/src/components/course/Stamp.jsx
// The stamp of one finished day: the terrain of that date in small, with its route. No two are the same.
// UI-12, UI-08 · docs/design/UI-12-streaks-and-stamps.md

import { memo, useMemo } from 'react';
import { contourMap } from '../../utils/contours';
import { routeBends } from '../../utils/course';

// The map inside the paper edge. 5 : 6, like the big map, so the hills are at the same places.
const MAP = { x: 7, y: 7, width: 50, height: 60 };
const MAX_STOPS = 8; // more would only be a scribble at this size

// date: '2026-12-30'. stops: how many things were done that day, one bend in the route for each.
// plain: only the map, without the paper around it. For a day that is shown, but has no stamp to give.
// Decoration: the date and the words beside it say the same.
export default memo(function Stamp({ date, stops, plain = false }) {
  const map = useMemo(() => contourMap(date, 20, 24, 6), [date]);
  const points = useMemo(() => {
    const bends = routeBends(Math.min(stops, MAX_STOPS) + 2, date); // with the start and the finish
    return bends.map((bend, i) => [MAP.x + (MAP.width * bend) / 100, MAP.y + 6 + ((MAP.height - 12) * i) / (bends.length - 1)]);
  }, [date, stops]);
  const [first, last] = [points[0], points.at(-1)];

  return (
    <svg className={plain ? 'stamp is-plain' : 'stamp'} viewBox={plain ? '7 7 50 60' : '0 0 64 74'} aria-hidden="true" focusable="false">
      {!plain && (
        <>
          <rect className="stamp-paper" width="64" height="74" />
          {/* The bites in the edge: round dots in the colour of the panel behind the stamp. */}
          <rect className="stamp-edge" width="64" height="74" pathLength="276" />
        </>
      )}
      <svg {...MAP} viewBox={`0 0 ${map.width} ${map.height}`}>
        <rect className="stamp-ground" width={map.width} height={map.height} />
        {map.paths.map((path, i) => (
          <path key={i} className="stamp-contour" d={path.d} />
        ))}
      </svg>
      <polyline className="stamp-route" points={points.map((point) => point.join()).join(' ')} />
      {points.slice(1, -1).map(([x, y]) => (
        <circle key={y} className="stamp-stop" cx={x} cy={y} r="2.4" />
      ))}
      <path className="stamp-mark" d={`M${first[0]} ${first[1] - 4}l4 7h-8z`} />
      <circle className="stamp-mark" cx={last[0]} cy={last[1]} r="3.6" />
    </svg>
  );
});
