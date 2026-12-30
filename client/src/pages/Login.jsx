// MapMyDay · client/src/pages/Login.jsx
// Login form.
// Steps 2.4, UI-06 · Week 2 · docs/design/UI-06-login-and-register.md

import { Link, useLocation } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import PasswordInput from '../components/common/PasswordInput';
import { useAuth } from '../context/AuthContext';
import useAuthForm from '../hooks/useAuthForm';

export default function Login() {
  const { login } = useAuth();
  const { state } = useLocation(); // { from: the page asked for, email: typed on the other form }
  const { form, update, submitting, error, fieldErrors, formProps } = useAuthForm(
    { email: state?.email ?? '', password: '' },
    {
      send: ({ email, password }) => login(email, password),
      fieldFor: (err) => (err.status === 401 ? 'password' : null), // a wrong password is the usual reason
    },
  );

  return (
    <form className="auth-form" {...formProps}>
      <h1>Log in</h1>

      {/* autoComplete "username": the word password managers look for beside a password. */}
      <Input label="Email" name="email" type="email" autoComplete="username" required value={form.email} onChange={update} error={fieldErrors.email} />
      <PasswordInput
        label="Password"
        name="password"
        autoComplete="current-password"
        required
        hide={submitting}
        value={form.password}
        onChange={update}
        error={fieldErrors.password}
      />

      {/* role="alert": a screen reader reads the server's message out loud as soon as it appears. */}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" aria-disabled={submitting}>
        {submitting ? 'Logging in…' : 'Log in'}
      </Button>

      <p className="auth-switch">
        No account yet?{' '}
        <Link to="/register" state={{ ...state, email: form.email }}>
          Create one
        </Link>
      </p>
    </form>
  );
}
