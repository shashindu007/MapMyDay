// MapMyDay · client/src/pages/Register.jsx
// Register form.
// Steps 2.4, UI-06 · Week 2 · docs/design/UI-06-login-and-register.md

import { Link, useLocation } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import PasswordInput from '../components/common/PasswordInput';
import { useAuth } from '../context/AuthContext';
import useAuthForm from '../hooks/useAuthForm';

export default function Register() {
  const { register } = useAuth();
  const { state } = useLocation(); // { from: the page asked for, email: typed on the other form }
  const { form, update, submitting, error, fieldErrors, formProps } = useAuthForm(
    { name: '', email: state?.email ?? '', password: '' },
    {
      send: register, // the new account is logged in straight away
      fieldFor: (err) => (err.status === 400 ? 'email' : null), // "Email is already registered" names no box
    },
  );

  // The browser checks required, minLength and maxLength first. The server checks again, because anyone can skip this form.
  return (
    <form className="auth-form" {...formProps}>
      <h1>Create your account</h1>

      <Input
        label="Name"
        name="name"
        autoComplete="name"
        required
        minLength={2}
        maxLength={100}
        value={form.name}
        onChange={update}
        error={fieldErrors.name}
      />
      <Input label="Email" name="email" type="email" autoComplete="email" required value={form.email} onChange={update} error={fieldErrors.email} />
      <PasswordInput
        label="Password (8 to 72 characters)"
        name="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={72}
        hide={submitting}
        value={form.password}
        onChange={update}
        error={fieldErrors.password}
      />

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" aria-disabled={submitting}>
        {submitting ? 'Creating account…' : 'Create account'}
      </Button>

      <p className="auth-switch">
        Already have an account?{' '}
        <Link to="/login" state={{ ...state, email: form.email }}>
          Log in
        </Link>
      </p>
    </form>
  );
}
