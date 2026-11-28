import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthPanel from '../components/AuthPanel';
import { Alert } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import { ROLE_HOME } from '../roles';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.mustChangePassword ? '/app/account' : from || ROLE_HOME[user.role]} replace />;

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { await login(email, password); navigate(from || '/app', { replace: true }); }
    catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-split">
      <AuthPanel />
      <div className="auth-side">
        <section className="auth-card">
          <h1>Welcome back</h1>
          <p className="muted">Sign in to book consultations, join video calls and view your prescriptions.</p>
          <form onSubmit={submit}>
            <label>Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></label>
            <label>Password
              <span className="pw-field">
                <input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" className="btn ghost small" onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
              </span>
            </label>
            <Alert>{error}</Alert>
            <button className="btn primary wide big" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <p className="muted">New patient? <Link to="/register" state={{ from }}>Create an account</Link> · <Link to="/">Browse hospitals</Link></p>
          <p className="muted">Staff accounts are created by your administrator. Forgot your password? Ask an administrator to reset it.</p>
        </section>
      </div>
    </div>
  );
}
