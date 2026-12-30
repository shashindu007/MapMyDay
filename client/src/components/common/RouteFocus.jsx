// MapMyDay · client/src/components/common/RouteFocus.jsx
// On every page change: the tab's title says the page, and the focus goes to the page's <h1>.
// Step 5.8, UI-11, UI-14, UI-15 · Week 5 · docs/FILE-STRUCTURE.md

import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { focusTitle } from '../../utils/focus';
import { PAGE_TITLES } from '../../utils/pages';

// Every page has its <h1> at once. Only while the session is checked for the first time, it can appear
// a moment later.
const TRIES = 30;
const EVERY_MS = 100;

// Renders nothing. Used once, in App.jsx.
//
// Why move the focus: in a single-page app a click on a link changes the page without loading a
// new one, so the focus stays on the link and a screen reader says nothing. Putting the focus on
// the new <h1> reads the page's name, and the next Tab continues from the top of that page.
// Not on the first load: then the browser already starts at the top.
export default function RouteFocus() {
  const { pathname } = useLocation();
  // The page the focus was last moved for. A plain "first load" flag is not enough: in development
  // React runs every effect twice on start, and the second run would look like a page change.
  const lastPath = useRef(pathname);

  useEffect(() => {
    document.title = PAGE_TITLES[pathname] ? `${PAGE_TITLES[pathname]} · MapMyDay` : 'MapMyDay';

    if (lastPath.current === pathname) return undefined; // the first load (or React's repeat of it)
    lastPath.current = pathname;

    // The tabs of Insights and Settings are links. The one that was pressed is still there, so the focus stays on it.
    if (document.activeElement?.closest('.page-tabs')) return undefined;

    let tries = 0;
    let timer;
    const tryFocus = () => {
      if (!focusTitle() && ++tries < TRIES) timer = setTimeout(tryFocus, EVERY_MS);
    };
    tryFocus();
    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
