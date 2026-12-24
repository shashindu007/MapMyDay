// MapMyDay · client/src/components/course/CourseMap.jsx
// The day as a route: a line through numbered checkpoints, and a mark for "you are here".
// UI-05 · docs/design/UI-05-today-as-a-course.md

import { useMemo } from 'react';
import { legPath, legX, routeBends, youAreHere } from '../../utils/course';
import { formatMinutes } from '../../utils/dates';
import { minutesToTime } from '../../utils/dayItems';
import Checkpoint from './Checkpoint';
import Contours from './Contours';

const FREE_FROM = 30; // a shorter gap is only a break, not worth a line of text
// The "you are here" mark stays this far from the two checkpoints of its leg, so it never covers one.
const HERE_MIN = 0.38;
const HERE_MAX = 0.68;

// The line from one checkpoint to the next. walked: the part already behind the user, 0 to 1.
// The way still to go is dashed and the way behind is solid. The drawing stretches to the row's
// height, and vector-effect (course.css) keeps the line itself equally thick.
function Leg({ from, to, walked, index }) {
  const d = legPath(from, to);
  return (
    <div className="course-leg" style={{ '--i': index }} aria-hidden="true">
      {walked < 1 && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="leg-ahead" d={d} />
        </svg>
      )}
      {walked > 0 && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ clipPath: `inset(0 -1rem ${(1 - walked) * 100}% -1rem)` }}>
          <path className="leg-behind" d={d} />
        </svg>
      )}
    </div>
  );
}

function Here({ x, top, nowMinutes }) {
  return (
    <span className="course-here" style={{ left: `${x}%`, top: `${top * 100}%` }} aria-hidden="true">
      {minutesToTime(nowMinutes)}
    </span>
  );
}

// stops: from buildCourse(). renderStop(stop): the words and buttons of one checkpoint; the page
// decides those. This component only draws the map around them.
export default function CourseMap({ stops, seed, nowMinutes, freshKey, renderStop }) {
  // One bend for the start, one for each stop, one for the finish.
  const bends = useMemo(() => routeBends(stops.length + 2, seed), [stops.length, seed]);
  const here = youAreHere(stops, nowMinutes);
  const finished = here.leg === stops.length - 1 && here.part === 1;

  // row 0 is the start; row i + 1 is stop i. The leg of a row goes from its mark to the next row's.
  const leg = (row) => {
    const isHere = row === here.leg + 1;
    const walked = row <= here.leg ? 1 : isHere ? here.part : 0;
    const top = Math.min(HERE_MAX, Math.max(HERE_MIN, here.part));
    return (
      <>
        <Leg from={bends[row]} to={bends[row + 1]} walked={walked} index={row} />
        {isHere && row > 0 && !finished && <Here x={legX(bends[row], bends[row + 1], top)} top={top} nowMinutes={nowMinutes} />}
      </>
    );
  };

  return (
    <div className="course">
      <Contours seed={seed} />
      <div className="course-end is-start" aria-hidden="true">
        <div className="course-track">
          {leg(0)}
          <svg className="course-mark" style={{ left: `${bends[0]}%` }} viewBox="0 0 48 48">
            <path d="M24 7l18 31H6z" />
          </svg>
        </div>
        <p>Start</p>
      </div>

      <ol className="course-stops" aria-label="Your day in time order">
        {stops.map((stop, i) => (
          <li key={stop.item.key} className={`course-stop is-${stop.state}`} style={{ '--i': i + 1 }}>
            <div className="course-track">
              {leg(i + 1)}
              <span className="course-mark" style={{ left: `${bends[i + 1]}%` }}>
                <Checkpoint state={stop.state} number={stop.number} fresh={stop.item.key === freshKey} />
              </span>
            </div>
            <div className="course-text">
              {renderStop(stop)}
              {stop.freeAfter >= FREE_FROM && <p className="course-free">{formatMinutes(stop.freeAfter)} free</p>}
            </div>
          </li>
        ))}
      </ol>

      <div className="course-end is-finish" aria-hidden="true">
        <div className="course-track">
          <svg className="course-mark" style={{ left: `${bends[stops.length + 1]}%` }} viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="19" />
            <circle cx="24" cy="24" r="11" />
          </svg>
        </div>
        <p>Finish</p>
      </div>
    </div>
  );
}
