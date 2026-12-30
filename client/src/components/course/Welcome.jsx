// MapMyDay · client/src/components/course/Welcome.jsx
// Around Login and Register: a map that says what the app does, and the form beside or below it.
// UI-06, UI-15 · docs/design/UI-06-login-and-register.md

import { useEffect } from 'react';
import { wakeServer } from '../../api/client';
import { legPath } from '../../utils/course';
import { Logo } from '../common/Icon';
import Checkpoint from './Checkpoint';
import Contours from './Contours';
import '../../styles/course.css';

// Only true sentences: each of these is something the app does today.
// bend: where the checkpoint sits across the route's column, in percent.
const STEPS = [
  { bend: 28, title: 'Plan your day', text: 'Give each thing a time. It becomes a checkpoint on the map of your day.' },
  { bend: 72, title: 'Do it', text: 'See what is on now, and focus on one thing with a timer.' },
  { bend: 36, title: 'See where your time went', text: 'Your week in one picture: time spent, focus time and your best day.' },
];

// One <main> for both pages, so the map stays and is drawn only once when the user goes from one
// form to the other. children: the form.
export default function Welcome({ children }) {
  useEffect(() => {
    wakeServer();
  }, []);

  return (
    <main className="welcome">
      <div className="welcome-map">
        {/* A fixed text and not a date: the map is the same on every visit. */}
        <Contours seed="MapMyDay" />
        <p className="welcome-brand">
          <Logo /> MapMyDay
        </p>
        <p className="welcome-line">Your day is a map.</p>
        <ol className="welcome-steps">
          {STEPS.map(({ bend, title, text }, i) => (
            <li key={title} style={{ '--i': i }}>
              <div className="course-track" aria-hidden="true">
                {i < STEPS.length - 1 && (
                  <div className="course-leg">
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                      <path className="leg-behind" d={legPath(bend, STEPS[i + 1].bend)} />
                    </svg>
                  </div>
                )}
                <span className="course-mark" style={{ '--bend': `${bend}%` }}>
                  <Checkpoint state="later" number={i + 1} />
                </span>
              </div>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="welcome-form">{children}</div>
    </main>
  );
}
