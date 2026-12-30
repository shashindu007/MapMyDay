// MapMyDay · client/src/components/course/StreakLine.jsx
// "12 days on course", and one kind sentence under it.
// UI-12, UI-15 · docs/design/UI-12-streaks-and-stamps.md

import { streakWords } from '../../utils/streak';

// streak: from useStreak(). children: a link beside the sentence, if the page has one.
// No streak yet: empty lines keep its place, so what is under it does not move when it comes.
export default function StreakLine({ streak, children }) {
  if (!streak) {
    return (
      <div className="streak" aria-hidden="true">
        <p className="streak-title">&nbsp;</p>
        <p className="page-note">
          &nbsp;
          <br />
          &nbsp;
        </p>
      </div>
    );
  }
  const { title, note } = streakWords(streak);
  return (
    <div className="streak">
      {/* aria-live: a screen reader hears "13 days on course" after Complete. */}
      <p className="streak-title" aria-live="polite">
        {title}
      </p>
      <p className="page-note">
        {note} {children}
      </p>
    </div>
  );
}
