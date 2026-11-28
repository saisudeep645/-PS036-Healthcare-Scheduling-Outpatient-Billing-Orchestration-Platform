import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Card, PageHead } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import { ROLE_HOME, ROLE_LABEL } from '../roles';

export const PASSWORD_HINT = 'At least 8 characters, with a letter and a number.';
export const PASSWORD_PATTERN = '(?=.*[A-Za-z])(?=.*\\d).{8,}';

export default function Account() {
  const { user, changePassword } = useAuth();
  const navigate = useNavigate();
  const forced = user.mustChangePassword;
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [msg, setMsg] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setMsg({});
    if (form.next !== form.confirm) return setMsg({ error: 'The new passwords do not match.' });
    try {
      await changePassword(form.current, form.next);
      setForm({ current: '', next: '', confirm: '' });
      setMsg({ ok: 'Password updated.' });
      if (forced) navigate(ROLE_HOME[user.role], { replace: true });
    } catch (err) { setMsg({ error: errMsg(err) }); }
  };

  return (
    <>
      <PageHead title="My account" sub={forced ? 'Choose your own password to continue.' : 'Your sign-in details.'} />
      {forced && <Alert type="ok">Your account was created by an administrator. Please set a personal password before using MediCare.</Alert>}
      <Card title="Profile">
        <p><strong>{user.name}</strong><br /><span className="muted">{user.email} · {ROLE_LABEL[user.role]}</span></p>
      </Card>
      <Card title="Change password">
        <form onSubmit={submit} style={{ maxWidth: 420 }}>
          <label>{forced ? 'Temporary password you were given' : 'Current password'}
            <input type="password" autoComplete="current-password" value={form.current} onChange={set('current')} required />
          </label>
          <label>New password
            <input type="password" autoComplete="new-password" pattern={PASSWORD_PATTERN} title={PASSWORD_HINT} value={form.next} onChange={set('next')} required />
          </label>
          <label>Confirm new password
            <input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required />
          </label>
          <p className="muted">{PASSWORD_HINT}</p>
          <Alert>{msg.error}</Alert>
          <Alert type="ok">{msg.ok}</Alert>
          <button className="btn primary">Update password</button>
        </form>
      </Card>
    </>
  );
}
