// MapMyDay · client/src/components/common/LoadError.jsx
// Something could not be loaded: what it was, why, what is still safe, and Try again.
// UI-15 · docs/design/UI-15-settings-and-states.md

import { useLayoutEffect, useRef, useState } from 'react';
import { focusTitle } from '../../utils/focus';
import Button from './Button';

// props:
//   what      what is missing, as the start of a sentence: 'Your week'
//   error     the reason (ApiError.message)
//   isOld     true when the page still shows what was loaded before
//   onRetry   loads again. It gives back a promise that ends when the load has ended, good or bad.
//
// The page keeps its error until a load works. Without that rule this card went away on every press,
// and the page under it said that nothing was planned.
export default function LoadError({ what, error, isOld = false, onRetry }) {
  const cardRef = useRef(null);
  const [tries, setTries] = useState(0);
  const [isTrying, setIsTrying] = useState(false);

  // It worked, so this card goes away, and the button with it. A keyboard user goes on from the title.
  // A layout effect cleans up while the card is still in the page, so its focus can still be seen.
  useLayoutEffect(
    () => () => {
      const card = cardRef.current;
      if (card?.contains(document.activeElement)) focusTitle(card.closest('dialog') ?? document);
    },
    [],
  );

  // The button is not disabled while trying: a disabled button loses the keyboard focus.
  const retry = async () => {
    if (isTrying) return;
    setIsTrying(true);
    try {
      await onRetry();
    } finally {
      setIsTrying(false);
      setTries((n) => n + 1);
    }
  };

  return (
    <div className="card load-error" ref={cardRef}>
      {/* key: the same words come again after a try that failed. Only a new element is read out again. */}
      <div role="alert" key={tries}>
        <p className="load-error-title">{isOld ? `${what} may be out of date` : `${what} could not be loaded`}</p>
        <p>{error}</p>
      </div>
      <p className="page-note">
        {isOld && 'You see what was loaded before. '}
        Everything you saved is safe.
      </p>
      <Button variant="secondary" aria-disabled={isTrying} onClick={retry}>
        {isTrying ? 'Trying…' : 'Try again'}
      </Button>
    </div>
  );
}
