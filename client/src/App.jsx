import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import AppShell from './components/common/AppShell';
import ProtectedRoute from './components/common/ProtectedRoute';
import RouteFocus from './components/common/RouteFocus';
import Spinner from './components/common/Spinner';
import FocusScene from './components/focus/FocusScene';
import { useAuth } from './context/AuthContext';
import { FocusProvider } from './context/FocusContext';
import { NotificationProvider } from './context/NotificationContext';
import { RoutineProvider } from './context/RoutineContext';
import { ScheduleProvider } from './context/ScheduleContext';
import { ScheduleEditorProvider } from './context/ScheduleEditorContext';
import { TaskProvider } from './context/TaskContext';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Routines from './pages/Routines';
import Settings from './pages/Settings';
import Tasks from './pages/Tasks';
import Today from './pages/Today';
import Week from './pages/Week';
import './App.css';

// The three chart pages carry Chart.js (about 200 kB). lazy() loads them only when someone opens
// them, so every other page stays small and fast to open.
const Analytics = lazy(() => import('./pages/Analytics'));
const FocusMetrics = lazy(() => import('./pages/FocusMetrics'));
const Wallet = lazy(() => import('./pages/Wallet'));
const chartPage = (page) => <Suspense fallback={<Spinner label="Loading the charts…" />}>{page}</Suspense>;

// The opposite of ProtectedRoute: Login and Register are only for someone who is not logged in.
function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner label="Checking your session…" />;
  if (!user) return children;

  // This runs the moment login succeeds, so it must also go back to the page the user first asked for.
  // ProtectedRoute saved that page in state.from.
  return <Navigate to={location.state?.from?.pathname || '/today'} replace />;
}

function App() {
  return (
    <>
    {/* Step 5.8: the tab title and the focus follow every page change, Login and Register too. */}
    <RouteFocus />
    <Routes>
      <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />

      {/* A route with no path is a layout: it guards every page inside it. */}
      {/* The providers are inside the guard: they only exist while someone is logged in, so a log out empties them. */}
      <Route
        element={
          <ProtectedRoute>
            <TaskProvider>
              <RoutineProvider>
              <ScheduleProvider>
                <ScheduleEditorProvider>
                  {/* Above every page, so the focus timer keeps running when the page changes. */}
                  <FocusProvider>
                    {/* Also above every page: reminders arrive on whatever page is open. */}
                    <NotificationProvider>
                      <Outlet />
                    </NotificationProvider>
                  </FocusProvider>
                </ScheduleEditorProvider>
              </ScheduleProvider>
              </RoutineProvider>
            </TaskProvider>
          </ProtectedRoute>
        }
      >
        {/* The whole screen for the timer: inside the providers, but without the menu around it. */}
        <Route path="/focus" element={<FocusScene />} />
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/today" element={<Today />} />
          <Route path="/week" element={<Week />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/routines" element={<Routines />} />
          <Route path="/wallet" element={chartPage(<Wallet />)} />
          <Route path="/analytics" element={chartPage(<Analytics />)} />
          <Route path="/focus-metrics" element={chartPage(<FocusMetrics />)} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      {/* Any other address, "/" too. Logged out, ProtectedRoute then sends it on to /login. */}
      <Route path="*" element={<Navigate to="/today" replace />} />
    </Routes>
    </>
  );
}

export default App;
