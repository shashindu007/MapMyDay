// MapMyDay · client/src/components/course/WeekRecap.jsx
// The recap at the top of the Week page: where the time went, the best day and one useful sentence.
// UI-08 · docs/design/UI-08-week-and-recap.md

import { countWords, formatMinutes, shortDay, weekdayName } from '../../utils/dates';
import Stamp from './Stamp';

// isLastWeek, recap: from pickRecap() in utils/recap.js.
export default function WeekRecap({ isLastWeek, recap }) {
  return (
    <section className="card recap" aria-labelledby="recap-title">
      <h2 id="recap-title">
        {isLastWeek ? 'Last week' : 'This week so far'}{' '}
        {isLastWeek && (
          <span className="task-group-date">
            {shortDay(recap.from)} to {shortDay(recap.to)}
          </span>
        )}
      </h2>
      {recap === null ? (
        <p className="page-note">Finish something you planned, and this shows where your time went and which day was your best.</p>
      ) : (
        <div className="recap-body">
          {recap.sentence && <p className="recap-sentence">{recap.sentence}</p>}
          <div className="recap-facts">
            {/* A number of 0 is left out: the recap shows what there was. */}
            <dl className="recap-numbers">
              {recap.spent > 0 && (
                <div>
                  <dt>Time spent</dt>
                  <dd>{formatMinutes(recap.spent)}</dd>
                </div>
              )}
              {recap.focus > 0 && (
                <div className="is-focus">
                  <dt>Focus time</dt>
                  <dd>
                    {formatMinutes(recap.focus)} <span>in {countWords(recap.sessions, 'session')}</span>
                  </dd>
                </div>
              )}
            </dl>
            {recap.best && (
              <div className="recap-best">
                <Stamp date={recap.best.date} stops={recap.best.done} plain />
                <p>
                  Best day
                  <strong>{weekdayName(recap.best.date)}</strong>
                  {countWords(recap.best.done, 'thing')} done
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
