// MapMyDay · client/src/components/common/PageGuard.jsx
// Catches a page that breaks, or whose file cannot be loaded, so the menu and the other pages stay.
// UI-15 · docs/design/UI-15-settings-and-states.md

import { Component } from 'react';
import { useLocation } from 'react-router-dom';
import { PAGE_TITLES } from '../../utils/pages';
import LoadError from './LoadError';

// React has no hook for this: only a class can catch an error of the components inside it.
// Without it, React takes the whole app off the screen, and what is left is a white page. That
// happened with the charts, which are a file of their own: offline, or after a new version was put
// online while the app was open (the old file is gone then).
class Catcher extends Component {
  state = { broken: false, path: this.props.path };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  // Another page was opened: that one is not broken.
  static getDerivedStateFromProps({ path }, state) {
    return path === state.path ? null : { broken: false, path };
  }

  render() {
    return this.state.broken ? this.props.fallback : this.props.children;
  }
}

// inPage: the page's own title is outside this guard and still there (Insights).
export default function PageGuard({ inPage = false, children }) {
  const { pathname } = useLocation();
  // Loading the whole app again also gets the newest version. React remembers a file that failed, so
  // asking for it again without that would fail again.
  const card = (
    <LoadError what="This page" error="Something went wrong while it was opened. Check your connection and try again." onRetry={() => window.location.reload()} />
  );
  const fallback = inPage ? (
    card
  ) : (
    <section className="page">
      <h1>{PAGE_TITLES[pathname] ?? 'MapMyDay'}</h1>
      {card}
    </section>
  );
  return (
    <Catcher path={pathname} fallback={fallback}>
      {children}
    </Catcher>
  );
}
