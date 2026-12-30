// MapMyDay · client/src/components/course/StreakLine.jsx
// "12 days on course", and one kind sentence under it.
// UI-12 · docs/design/UI-12-streaks-and-stamps.md

import { streakWords } from '../../utils/streak';

// streak: from useStreak(). children: a link beside the sentence, if the page has one.
export default function StreakLine({ streak, children }) {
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
