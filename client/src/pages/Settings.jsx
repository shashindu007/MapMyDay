// MapMyDay · client/src/pages/Settings.jsx
// The frame of the Settings page: a small menu, and one of the four parts below it.
// Steps 4.7, 5.5, UI-12, UI-15 · Weeks 4, 5 · docs/design/UI-15-settings-and-states.md

import { useCallback, useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import LoadError from '../components/common/LoadError';
import Spinner, { Blank } from '../components/common/Spinner';
import PasswordPart from '../components/settings/PasswordPart';
import ProfilePart from '../components/settings/ProfilePart';
import RegionPart from '../components/settings/RegionPart';
import RemindersPart from '../components/settings/RemindersPart';
import { useAuth } from '../context/AuthContext';

// Links, because each part has its own address, like the tabs of Insights: a refresh, a bookmark and
// the Back button work, and other pages can link to one part.
const PARTS = [
  { key: 'profile', to: '/settings', name: 'Profile', Part: ProfilePart },
  { key: 'region', to: '/settings/region', name: 'Region', Part: RegionPart },
  { key: 'reminders', to: '/settings/reminders', name: 'Reminders', Part: RemindersPart },
  { key: 'password', to: '/settings/password', name: 'Password', Part: PasswordPart },
];

const NOTE = 'Each part is saved on its own.';

// All four are in the page, and three of them are hidden. So what is typed in one part is still there
// after a look at another one. The part that is hidden cannot remind the user to save, so this does.
function Parts({ open }) {
  const [unsaved, setUnsaved] = useState({});
  // One function for each part, and the same ones on every render (useSettingsForm lists them in an effect).
  const [report] = useState(() =>
    Object.fromEntries(PARTS.map(({ key }) => [key, (isChanged) => setUnsaved((now) => ({ ...now, [key]: isChanged }))])),
  );
  const names = PARTS.filter(({ key }) => unsaved[key]).map(({ name }) => name);

  return (
    <>
      <p className="page-note settings-note" aria-live="polite">
        {names.length > 0 ? `Not saved yet: ${names.join(', ')}.` : NOTE}
      </p>
      {PARTS.map(({ key, Part }) => (
        <div key={key} hidden={key !== open}>
          <div className="settings-part">
            <Part onChanged={report[key]} />
          </div>
        </div>
      ))}
    </>
  );
}

export default function Settings() {
  const { part } = useParams();
  const { loading, error, checkSession } = useAuth();
  // The forms start with the user, so it must be the newest one: an old name in the box would be saved
  // over a newer one from another device. The server may work again by now, so ask once more first.
  const [asking, setAsking] = useState(Boolean(error));
  const askAgain = useCallback(() => checkSession().finally(() => setAsking(false)), [checkSession]);
  useEffect(() => {
    if (asking) askAgain();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  const open = PARTS.find(({ key }) => key === part)?.key ?? 'profile';
  let content = <Parts open={open} />;
  if (loading || asking) {
    content = (
      <>
        <p className="page-note settings-note">{NOTE}</p>
        <div className="settings-part">
          <Spinner label="Loading your settings…">
            <Blank rem={43} />
          </Spinner>
        </div>
      </>
    );
  } else if (error) {
    content = <LoadError what="Your settings" error={error} onRetry={checkSession} />;
  }

  return (
    <section className="page">
      <h1>Settings</h1>
      <nav className="page-tabs" aria-label="Settings">
        {PARTS.map(({ key, to, name }) => (
          <NavLink key={key} to={to} end className="page-tab">
            {name}
          </NavLink>
        ))}
      </nav>
      {content}
    </section>
  );
}
