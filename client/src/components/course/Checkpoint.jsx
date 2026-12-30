// MapMyDay · client/src/components/course/Checkpoint.jsx
// The mark of one checkpoint. Its SHAPE says the state, so colour is never the only sign.
// Also the mark of one day on the Week page.
// UI-05, UI-08 · docs/design/UI-05-today-as-a-course.md

import { punchPattern } from '../../utils/course';

// state: 'later' (a circle with its number), 'now' (a flag), 'done' (punched), 'missed' (dashed and
// crossed), 'review' (a question mark). Only for a day: 'part' (a circle with its number, green as far
// as the day was done: share, 0 to 1) and 'rest' (a small dot). fresh: it was finished a moment ago, so the punch is played.
// Decoration for the eye: the words beside it say the state too.
export default function Checkpoint({ state, number, share = 0, fresh = false }) {
  return (
    <svg className={`checkpoint is-${state} ${fresh ? 'is-fresh' : ''}`} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {fresh && <circle className="checkpoint-ring" cx="24" cy="24" r="20" />}
      <g className="checkpoint-body">
        <circle className="checkpoint-disc" cx="24" cy="24" r={state === 'rest' ? 7 : 20} />
        {state === 'part' && share > 0 && (
          <circle className="checkpoint-share" cx="24" cy="24" r="20" pathLength="1" strokeDasharray={`${share} 1`} transform="rotate(-90 24 24)" />
        )}
        {state === 'done' &&
          punchPattern(number).map((pin, i) => pin && <circle key={i} className="checkpoint-pin" cx={15 + (i % 3) * 9} cy={15 + Math.floor(i / 3) * 9} r="3" />)}
        {state === 'now' && (
          <>
            <path className="checkpoint-line" d="M17 36V12" />
            <path className="checkpoint-flag" d="M17 13h16v14H17z" />
            <path className="checkpoint-fold" d="M33 13v14H17z" />
          </>
        )}
        {state === 'missed' && <path className="checkpoint-line" d="M16 32l16-16" />}
        {['later', 'review', 'part'].includes(state) && (
          <text x="24" y="31" textAnchor="middle">
            {state === 'review' ? '?' : number}
          </text>
        )}
      </g>
    </svg>
  );
}
