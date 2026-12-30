import { lazy } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import AppShell from './components/common/AppShell';
import ProtectedRoute from './components/common/ProtectedRoute';
import RouteFocus from './components/common/RouteFocus';
import Spinner from './components/common/Spinner';
import Welcome from './components/course/Welcome';
import FocusScene from './components/focus/FocusScene';
import { useAuth } from './context/AuthContext';
import { FocusProvider } from './context/FocusContext';
import { NotificationProvider } from './context/NotificationContext';
import { RoutineProvider } from './context/RoutineContext';
import { ScheduleProvider } from './context/ScheduleContext';
import { ScheduleEditorProvider } from './context/ScheduleEditorContext';
import { TaskProvider } from './context/TaskContext';
import Dashboard from './pages/Dashboard';
import Insights from './pages/Insights';
import Login from './pages/Login';
import Register from './pages/Register';
import Routines from './pages/Routines';
import Settings from './pages/Settings';
import Tasks from './pages/Tasks';
import Today from './pages/Today';
import Wallet from './pages/Wallet';
import Week from './pages/Week';
import './App.css';

// The Insights tabs carry Chart.js (about 180 kB). lazy() loads them only when someone opens them, so
// every other page stays small and fast to open. Insights itself shows the title and waits for them.
const Analytics = lazy(() => import('./pages/Analytics'));
const FocusMetrics = lazy(() => import('./pages/FocusMetrics'));

// The opposite of ProtectedRoute: Login and Register are only for someone who is not logged in.
function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading && !user) return <Spinner label="Checking your session…" />;
  if (!user) return children;

  // This runs the moment login or register succeeds. Login goes back to the page the user first asked
  // for (ProtectedRoute saved it in state.from), with its ?tab= too. A new account always starts on
  // Today: every other page is still empty.
  const from = location.pathname === '/login' ? location.state?.from : null;
  return <Navigate to={from ? from.pathname + from.search : '/today'} replace />;
}

function App() {
  return (
    <>
    {/* Step 5.8: the tab title and the focus follow every page change, Login and Register too. */}
    <RouteFocus />
    <Routes>
      <Route element={<PublicOnly><Welcome><Outlet /></Welcome></PublicOnly>}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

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
          <Route path="/wallet" element={<Wallet />} />
          {/* One page with two tabs, and an address for each. */}
          <Route element={<Insights />}>
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/focus-metrics" element={<FocusMetrics />} />
          </Route>
          {/* The same element for every part, so what is typed in one part stays while another is open. */}
          <Route path="/settings/:part?" element={<Settings />} />
        </Route>
      </Route>

      {/* Any other address, "/" too. Logged out, ProtectedRoute then sends it on to /login. */}
      <Route path="*" element={<Navigate to="/today" replace />} />
    </Routes>
    </>
  );
}

export default App;
