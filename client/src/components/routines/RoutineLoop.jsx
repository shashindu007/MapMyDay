// MapMyDay · client/src/components/routines/RoutineLoop.jsx
// A routine as a round route: one checkpoint for each step, and their number in the middle.
// UI-10 · docs/design/UI-10-routines-and-planner.md

import { colorFor, loopShape } from '../../utils/routines';

const MAX_MARKS = 24; // more would touch each other. The number in the middle is always the real one
const NUMBERED = 10;

// Decoration for the eye: the list of steps beside it says the same.
export default function RoutineLoop({ routine }) {
  const count = routine.items.length;
  const { path, marks } = loopShape(Math.min(count, MAX_MARKS), routine.id);
  const isNumbered = count <= NUMBERED;
  return (
    <svg className={routine.is_active ? 'loop' : 'loop is-off'} style={{ '--loop': colorFor(routine.color) }} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <path d={path} />
      {marks.map(({ x, y }, i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={isNumbered ? 10 : 4} />
          {isNumbered && (
            <text x={x} y={y + 4.5}>
              {i + 1}
            </text>
          )}
        </g>
      ))}
      <text className="loop-count" x="60" y="62">
        {count}
      </text>
      <text x="60" y="76">
        {count === 1 ? 'step' : 'steps'}
      </text>
    </svg>
  );
}
