import { useState } from 'react';
import api, { errMsg } from '../services/api';
import { ROLE_LABEL } from '../roles';
import { Alert, Card } from './ui';

const PW_PATTERN = '(?=.*[A-Za-z])(?=.*\\d).{8,}';

/** Facility admins can onboard doctor and receptionist logins for their facility. */
export default function StaffOnboarding() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'RECEPTIONIST' });
  const [msg, setMsg] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setMsg({});
    try {
      await api.post('/api/users', form);
      setMsg({ ok: `${ROLE_LABEL[form.role]} account created for ${form.email}. They must change the temporary password at first sign-in.` });
      setForm({ ...form, name: '', email: '', password: '' });
    } catch (err) { setMsg({ error: errMsg(err) }); }
  };
  return (
    <Card title="Create a staff login">
      <form className="grid-form" onSubmit={submit}>
        <input placeholder="Full name" value={form.name} onChange={set('name')} required />
        <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
        <input type="text" autoComplete="off" pattern={PW_PATTERN} title="At least 8 characters, with a letter and a number."
          placeholder="Temporary password (8+, letter + number)" value={form.password} onChange={set('password')} required />
        <select value={form.role} onChange={set('role')}>
          <option value="RECEPTIONIST">Receptionist</option>
          <option value="DOCTOR">Doctor (login only)</option>
        </select>
        <button className="btn primary">Create login</button>
      </form>
      <p className="muted">For a new doctor, use the Doctors tab: it creates the profile and the login together. Billing, finance and admin accounts are created by an administrator.</p>
      <Alert>{msg.error}</Alert>
      <Alert type="ok">{msg.ok}</Alert>
    </Card>
  );
}
