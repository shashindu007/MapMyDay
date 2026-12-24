// MapMyDay · client/src/components/course/Contours.jsx
// The contour lines behind a panel. Decoration: every seed (a date) gives its own terrain.
// UI-05 · docs/design/UI-05-today-as-a-course.md

import { memo, useMemo } from 'react';
import { contourMap } from '../../utils/contours';

// memo: the page draws again every 30 seconds, and the terrain of a day never changes.
export default memo(function Contours({ seed }) {
  const map = useMemo(() => contourMap(seed), [seed]);
  return (
    <svg className="contours" viewBox={`0 0 ${map.width} ${map.height}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {map.paths.map((path, i) => (
        <path key={i} d={path.d} className={path.thick ? 'thick' : undefined} />
      ))}
    </svg>
  );
});
