import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ALL_ROLES, ROLE_LABEL } from '../roles';
import { Alert, Card, Modal, fmtDate } from './ui';

const PRIVILEGED = ['ADMIN', 'SUPER_ADMIN'];
const PW_PATTERN = '(?=.*[A-Za-z])(?=.*\\d).{8,}';
const PW_HINT = 'At least 8 characters, with a letter and a number.';
const blank = { name: '', email: '', password: '', role: 'PATIENT' };

/** ADMIN manages every non-admin role. SUPER_ADMIN additionally manages administrators. */
export default function UserManager({ onlyAdmins = false }) {
  const { user: me } = useAuth();
  const isSuper = me.role === 'SUPER_ADMIN';
  const assignable = isSuper ? ALL_ROLES : ALL_ROLES.filter((r) => !PRIVILEGED.includes(r));
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ ...blank, role: onlyAdmins ? 'ADMIN' : 'PATIENT' });
  const [filter, setFilter] = useState('');
  const [reset, setReset] = useState(null);
  const [resetPw, setResetPw] = useState('');
  const [msg, setMsg] = useState({});

  const load = () => api.get('/api/users').then((r) => setUsers(r.data)).catch((e) => setMsg({ error: errMsg(e) }));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const manageable = (u) => u.id !== me.id && (isSuper || !PRIVILEGED.includes(u.role));

  const create = async (e) => {
    e.preventDefault(); setMsg({});
    try {
      await api.post('/api/users', form);
      setForm({ ...blank, role: form.role });
      setMsg({ ok: `Account created for ${form.email}. Give them the temporary password; they must change it at first sign-in.` });
      load();
    } catch (err) { setMsg({ error: errMsg(err) }); }
  };
  const act = async (fn) => { setMsg({}); try { await fn(); load(); } catch (err) { setMsg({ error: errMsg(err) }); } };
  const doReset = () => act(async () => {
    await api.patch(`/api/users/${reset.id}/password`, { password: resetPw });
    setMsg({ ok: `Temporary password set for ${reset.email}. They must change it at next sign-in.` });
    setReset(null); setResetPw('');
  });

  const shown = users.filter((u) => (onlyAdmins ? PRIVILEGED.includes(u.role) : true) && (!filter || u.role === filter));

  return (
    <>
      <Card title={onlyAdmins ? 'Create administrator' : 'Create account'}>
        <form className="grid-form" onSubmit={create}>
          <input placeholder="Full name" value={form.name} onChange={set('name')} required />
          <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
          <input type="text" autoComplete="off" pattern={PW_PATTERN} title={PW_HINT} placeholder="Temporary password (8+, letter + number)" value={form.password} onChange={set('password')} required />
          <select value={form.role} onChange={set('role')}>
            {(onlyAdmins ? PRIVILEGED : assignable).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
          <button className="btn primary">Create account</button>
        </form>
        <p className="muted">Doctors also need a profile: add them in the Doctors tab (it can create the login for you).</p>
        <Alert>{msg.error}</Alert>
        <Alert type="ok">{msg.ok}</Alert>
      </Card>

      <Card title={onlyAdmins ? 'Administrators' : 'Users'}
        actions={!onlyAdmins && (
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All roles</option>
            {ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        )}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {shown.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td><td>{u.email}</td>
                  <td>
                    {manageable(u) ? (
                      <select value={u.role} onChange={(e) => act(() => api.patch(`/api/users/${u.id}/role`, { role: e.target.value }))}>
                        {assignable.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                      </select>
                    ) : ROLE_LABEL[u.role]}
                  </td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td><span className={`badge badge-${u.enabled ? 'paid' : 'cancelled'}`}>{u.enabled ? 'Active' : 'Disabled'}</span></td>
                  <td className="actions">
                    {manageable(u) && (
                      <>
                        <button className="btn small" onClick={() => { setReset(u); setResetPw(''); }}>Reset password</button>
                        <button className="btn small" onClick={() => act(() => api.patch(`/api/users/${u.id}/enabled`, { enabled: !u.enabled }))}>
                          {u.enabled ? 'Disable' : 'Enable'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {reset && (
        <Modal title={`Reset password · ${reset.name}`} onClose={() => setReset(null)}>
          <p className="muted">Set a temporary password for {reset.email}. They will be asked to choose a new one at next sign-in.</p>
          <input type="text" autoComplete="off" pattern={PW_PATTERN} title={PW_HINT} placeholder="Temporary password" value={resetPw} onChange={(e) => setResetPw(e.target.value)} />
          <button className="btn primary" disabled={!new RegExp(`^${PW_PATTERN}$`).test(resetPw)} onClick={doReset}>Set temporary password</button>
        </Modal>
      )}
    </>
  );
}
