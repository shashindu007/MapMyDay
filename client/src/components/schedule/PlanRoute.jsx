// MapMyDay · client/src/components/schedule/PlanRoute.jsx
// The day while it is being planned, as a route: beside the rows on wide screens, a strip above them on phones.
// UI-10 · docs/design/UI-10-routines-and-planner.md

import { useMemo } from 'react';
import { legPath, routeBends } from '../../utils/course';
import { formatMinutes } from '../../utils/dates';
import { minutesToTime } from '../../utils/dayItems';
import { planWords } from '../../utils/planner';
import Checkpoint from '../course/Checkpoint';
import '../../styles/course.css';

// The strip is to scale: an hour is equally long everywhere, so free time can be seen.
function Strip({ stops }) {
  const from = stops[0].start;
  const to = Math.max(...stops.map((stop) => stop.end));
  const percent = (minutes) => `${(minutes / (to - from)) * 100}%`;
  return (
    <div className="plan-strip" aria-hidden="true">
      <div className="plan-strip-line">
        {stops.map((stop) => (
          <i
            key={stop.key}
            className={[stop.isClash && 'is-clash', stop.isStep && 'is-step', stop.lane === 1 && 'is-beside'].filter(Boolean).join(' ')}
            style={{ left: percent(stop.start - from), width: percent(stop.end - stop.start) }}
          />
        ))}
      </div>
      <span>{minutesToTime(from)}</span>
      <span>{minutesToTime(to)}</span>
    </div>
  );
}

// route: from planRoute(). seed: the date, so a day keeps its bends while the user types.
export default function PlanRoute({ route, seed }) {
  const { stops } = route;
  const bends = useMemo(() => routeBends(stops.length, seed), [stops.length, seed]);
  if (stops.length === 0) return null;
  return (
    <section className="plan-route" aria-label="The day as a route">
      <Strip stops={stops} />
      <p className="plan-sum">{planWords(route)}</p>
      <ol>
        {stops.map((stop, i) => (
          <li key={stop.key} className={stop.isClash ? 'is-clash' : undefined}>
            <div className="course-track" aria-hidden="true">
              {i < stops.length - 1 && (
                <div className="course-leg">
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    {/* Dashed where time is free. */}
                    <path className={stop.freeAfter > 0 ? 'leg-ahead' : 'leg-behind'} d={legPath(bends[i], bends[i + 1])} />
                  </svg>
                </div>
              )}
              <span className="course-mark" style={{ left: `${bends[i]}%` }}>
                <Checkpoint state={stop.isStep ? 'rest' : 'later'} number={i + 1} />
              </span>
            </div>
            <div className="plan-stop">
              <span className="task-time">
                {minutesToTime(stop.start)}–{minutesToTime(stop.end)}
              </span>
              <strong>{stop.title}</strong>
              {stop.isStep && <span>From your routine</span>}
              {stop.isClash && <span className="plan-clash">Same time</span>}
              {stop.freeAfter > 0 && <span className="course-free">{formatMinutes(stop.freeAfter)} free</span>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
