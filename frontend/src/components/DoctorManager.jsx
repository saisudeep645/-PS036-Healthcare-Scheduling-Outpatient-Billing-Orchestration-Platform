import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { Alert, Card, Empty, fmtMoney } from './ui';
import AvailabilityManager from './AvailabilityManager';

const PASSWORD_PATTERN = '(?=.*[A-Za-z])(?=.*\\d).{8,}';
const empty = {
  name: '', email: '', specialization: '', qualification: '', hospitalId: '', phone: '',
  consultationFee: 500, onlineFee: '', online: true, offline: true, experienceYears: '', languages: '', about: '',
};

/** Doctor profiles. Admins can also create the doctor's login in the same step. */
export default function DoctorManager() {
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [account, setAccount] = useState({ create: true, password: '' });
  const [schedule, setSchedule] = useState(null);
  const [msg, setMsg] = useState({});

  const load = () => {
    api.get('/api/doctors').then((r) => setDoctors(r.data)).catch((e) => setMsg({ error: errMsg(e) }));
    api.get('/api/hospitals').then((r) => setHospitals(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setMsg({});
    const modes = [form.online && 'ONLINE', form.offline && 'OFFLINE'].filter(Boolean);
    if (!modes.length) return setMsg({ error: 'Choose at least one consultation type (video or in person).' });
    const body = {
      name: form.name, email: form.email, specialization: form.specialization, qualification: form.qualification,
      phone: form.phone, facility: '', consultationFee: Number(form.consultationFee),
      hospitalId: form.hospitalId ? Number(form.hospitalId) : null,
      onlineFee: form.onlineFee === '' ? null : Number(form.onlineFee),
      consultationModes: modes.join(','),
      experienceYears: form.experienceYears === '' ? null : Number(form.experienceYears),
      languages: form.languages, about: form.about,
    };
    try {
      if (editId) {
        await api.put(`/api/doctors/${editId}`, body);
        setMsg({ ok: 'Doctor updated' });
      } else {
        await api.post('/api/doctors', body);
        let note = 'Doctor added. Now add their available time slots with “Schedule”.';
        if (account.create) {
          try {
            await api.post('/api/users', { name: form.name, email: form.email, password: account.password, role: 'DOCTOR' });
            note = `Doctor added with login ${form.email}. They must change the temporary password at first sign-in. Now add their time slots with “Schedule”.`;
          } catch (err) {
            note = `Doctor profile saved, but the login was not created: ${errMsg(err)}`;
          }
        }
        setMsg({ ok: note });
      }
      setForm(empty); setEditId(null); setAccount({ create: true, password: '' }); load();
    } catch (err) { setMsg({ error: errMsg(err) }); }
  };
  const edit = (d) => {
    setEditId(d.id); window.scrollTo({ top: 0, behavior: 'smooth' });
    const modes = (d.consultationModes || 'ONLINE,OFFLINE').toUpperCase();
    setForm({
      name: d.name, email: d.email, specialization: d.specialization, qualification: d.qualification || '',
      hospitalId: d.hospitalId ? String(d.hospitalId) : '', phone: d.phone || '', consultationFee: d.consultationFee,
      onlineFee: d.onlineFee ?? '', online: modes.includes('ONLINE'), offline: modes.includes('OFFLINE'),
      experienceYears: d.experienceYears ?? '', languages: d.languages || '', about: d.about || '',
    });
  };
  const remove = async (d) => {
    if (!window.confirm(`Deactivate ${d.name}? They will no longer appear in search.`)) return;
    try { await api.delete(`/api/doctors/${d.id}`); if (schedule?.id === d.id) setSchedule(null); load(); }
    catch (err) { setMsg({ error: errMsg(err) }); }
  };

  return (
    <>
      <Card title={editId ? 'Edit doctor' : 'Add a doctor'}>
        {hospitals.length === 0 && <Alert type="ok">Tip: add a hospital first (Hospitals tab) so you can attach doctors to it.</Alert>}
        <form onSubmit={submit}>
          <div className="grid-form">
            <input placeholder="Full name (e.g. Dr. Asha Rao) *" value={form.name} onChange={set('name')} required />
            <input type="email" placeholder="Login e-mail *" value={form.email} onChange={set('email')} required disabled={!!editId} />
            <input placeholder="Specialization (e.g. Cardiology) *" value={form.specialization} onChange={set('specialization')} required />
            <input placeholder="Qualification (MBBS, MD)" value={form.qualification} onChange={set('qualification')} />
            <select value={form.hospitalId} onChange={set('hospitalId')}>
              <option value="">Hospital / clinic…</option>
              {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name} — {h.city}</option>)}
            </select>
            <input placeholder="Phone" value={form.phone} onChange={set('phone')} />
            <input type="number" min="0" placeholder="In-person fee (₹) *" value={form.consultationFee} onChange={set('consultationFee')} required />
            <input type="number" min="0" placeholder="Video consultation fee (₹)" value={form.onlineFee} onChange={set('onlineFee')} />
            <input type="number" min="0" max="70" placeholder="Years of experience" value={form.experienceYears} onChange={set('experienceYears')} />
            <input placeholder="Languages (English, Telugu)" value={form.languages} onChange={set('languages')} />
          </div>
          <div className="row" style={{ margin: '10px 0' }}>
            <label className="check"><input type="checkbox" checked={form.offline} onChange={set('offline')} /> In-person visits</label>
            <label className="check"><input type="checkbox" checked={form.online} onChange={set('online')} /> Video consultations</label>
          </div>
          <label>About the doctor
            <input placeholder="A line or two patients will see" maxLength={500} value={form.about} onChange={set('about')} />
          </label>
          {!editId && (
            <div className="loc-box">
              <label className="check"><input type="checkbox" checked={account.create} onChange={(e) => setAccount({ ...account, create: e.target.checked })} /> Also create a login for this doctor</label>
              {account.create && (
                <input type="text" autoComplete="off" pattern={PASSWORD_PATTERN} title="At least 8 characters, with a letter and a number."
                  placeholder="Temporary password (8+ chars, letter + number)" value={account.password}
                  onChange={(e) => setAccount({ ...account, password: e.target.value })} required />
              )}
              <span className="muted">Share the e-mail and temporary password with the doctor. They will be asked to choose their own at first sign-in.</span>
            </div>
          )}
          <Alert>{msg.error}</Alert>
          <Alert type="ok">{msg.ok}</Alert>
          <div className="row">
            <button className="btn primary">{editId ? 'Save changes' : 'Add doctor'}</button>
            {editId && <button type="button" className="btn" onClick={() => { setEditId(null); setForm(empty); }}>Cancel edit</button>}
          </div>
        </form>
      </Card>

      <Card title="Doctors">
        {doctors.length === 0 ? <Empty>No doctors yet.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Specialization</th><th>Hospital</th><th>Fee</th><th></th></tr></thead>
              <tbody>
                {doctors.map((d) => (
                  <tr key={d.id}>
                    <td>{d.name}<br /><span className="muted">{d.email}</span></td>
                    <td>{d.specialization}</td><td>{d.facility || '—'}</td>
                    <td>{fmtMoney(d.consultationFee)}{d.onlineFee != null && <><br /><span className="muted">video {fmtMoney(d.onlineFee)}</span></>}</td>
                    <td className="actions">
                      <button className="btn small" onClick={() => setSchedule(d)}>Schedule</button>
                      <button className="btn small" onClick={() => edit(d)}>Edit</button>
                      <button className="btn small danger" onClick={() => remove(d)}>Deactivate</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {schedule && <AvailabilityManager doctorId={schedule.id} title={`Schedule · ${schedule.name}`} />}
    </>
  );
}
