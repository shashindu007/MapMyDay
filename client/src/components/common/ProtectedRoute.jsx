// MapMyDay · client/src/components/common/ProtectedRoute.jsx
// Spinner while loading, the page when logged in, otherwise redirect to /login.
// Step 2.5 · Week 2 · docs/FILE-STRUCTURE.md

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Spinner from './Spinner';

// Wrap any page that needs a logged-in user.
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Still asking /auth/me. Deciding now would send a logged-in user to /login after every refresh.
  if (loading) return <Spinner label="Checking your session…" />;

  // state.from remembers the page the user wanted, so Login can send them back there.
  // replace: /login takes the place of this page in the history, so Back does not loop.
  return user ? children : <Navigate to="/login" replace state={{ from: location }} />;
}
