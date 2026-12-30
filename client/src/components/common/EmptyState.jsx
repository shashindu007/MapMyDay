// MapMyDay · client/src/components/common/EmptyState.jsx
// A page or a part with nothing in it yet: an unmarked map, one sentence, and the next step.
// UI-05, UI-15 · docs/design/UI-15-settings-and-states.md

import Contours from '../course/Contours';
import '../../styles/course.css';

// props:
//   seed      a text; each one has its own terrain
//   title     what is not there yet
//   as        the heading's level: 'h2', or 'h3' inside a part that has its own h2
//   text      one sentence: what belongs here
//   children  ONE button or link: the next step
export default function EmptyState({ seed, title, as: Title = 'h2', text, children }) {
  return (
    <section className="empty-map">
      <Contours seed={seed} />
      <div className="empty-map-text">
        <Title>{title}</Title>
        <p>{text}</p>
        {children}
      </div>
    </section>
  );
}
