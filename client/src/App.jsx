import { Navigate, Route, Routes } from 'react-router-dom';
import Button from './components/common/Button';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import Login from './pages/Login';
import Register from './pages/Register';
import './App.css';

// A temporary start page that proves login works. Step 2.5 replaces it with the app shell and the real pages.
function Home() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <main className="preview">
      <h1>Hello, {user.name}</h1>
      <p className="preview-note">
        You are logged in as {user.email} · timezone {user.timezone}
      </p>
      <div className="preview-row">
        <Button variant="secondary" onClick={toggleTheme}>
          Switch to {theme === 'dark' ? 'light' : 'dark'} mode
        </Button>
        <Button variant="danger" onClick={logout}>
          Log out
        </Button>
      </div>
    </main>
  );
}

function App() {
  const { user, loading } = useAuth();

  // Wait for /auth/me. Without this, a logged-in user would see the login page flash after a refresh.
  if (loading) {
    return (
      <p className="app-loading" role="status">
        Checking your session…
      </p>
    );
  }

  // A logged-in user has no reason to see Login or Register; a logged-out user cannot see Home.
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      {/* Step 2.5 moves this check into ProtectedRoute and adds the real pages. */}
      <Route path="/" element={user ? <Home /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
