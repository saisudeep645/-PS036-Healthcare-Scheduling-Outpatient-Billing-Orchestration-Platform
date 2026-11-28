import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthPanel from '../components/AuthPanel';
import { Alert } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError('');
    try { await register(form.name, form.email, form.password); navigate(from || '/app', { replace: true }); }
    catch (err) { setError(errMsg(err)); }
  };

  return (
    <div className="auth-split">
      <AuthPanel />
      <div className="auth-side">
        <section className="auth-card">
          <h1>Create your account</h1>
          <p className="muted">Free for patients. Staff accounts (doctors, billing, admins) are created by an administrator.</p>
          <form onSubmit={submit}>
            <label>Full name<input value={form.name} onChange={set('name')} required autoFocus /></label>
            <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
            <label>Password<input type="password" autoComplete="new-password" pattern="(?=.*[A-Za-z])(?=.*\d).{8,}" title="At least 8 characters, with a letter and a number." value={form.password} onChange={set('password')} required /></label>
            <p className="muted">At least 8 characters, with a letter and a number.</p>
            <Alert>{error}</Alert>
            <button className="btn primary wide big">Create account</button>
          </form>
          <p className="muted">Already registered? <Link to="/login" state={{ from }}>Sign in</Link></p>
        </section>
      </div>
    </div>
  );
}
