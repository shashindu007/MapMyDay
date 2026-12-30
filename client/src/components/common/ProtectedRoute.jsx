// MapMyDay · client/src/components/common/ProtectedRoute.jsx
// Spinner while loading, the page when logged in, otherwise redirect to /login.
// Steps 2.5, UI-15 · Week 2 · docs/FILE-STRUCTURE.md

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Spinner from './Spinner';

// Wrap any page that needs a logged-in user.
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // There is a token, but this browser has no saved user. Deciding now would send a logged-in user to
  // /login, so wait for /auth/me. With a saved user the page is there at once (AuthContext).
  if (loading && !user) return <Spinner label="Checking your session…" />;

  // state.from remembers the page the user wanted, so Login can send them back there.
  // replace: /login takes the place of this page in the history, so Back does not loop.
  return user ? children : <Navigate to="/login" replace state={{ from: location }} />;
}
