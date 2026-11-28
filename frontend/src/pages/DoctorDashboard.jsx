import { useEffect, useState } from 'react';
import AppointmentsTable from '../components/AppointmentsTable';
import AvailabilityManager from '../components/AvailabilityManager';
import { Alert, Card, PageHead, Rating, Stat } from '../components/ui';
import api, { errMsg } from '../services/api';

const modeList = (s) => (s ? s.split(',').map((x) => x.trim().toUpperCase()) : ['ONLINE', 'OFFLINE']);

export default function DoctorDashboard() {
  const [doc, setDoc] = useState(null);
  const [form, setForm] = useState({});
  const [appts, setAppts] = useState([]);
  const [msg, setMsg] = useState({});

  const load = async () => {
    try {
      const { data } = await api.get('/api/doctors/me');
      setDoc(data);
      setForm({
        specialization: data.specialization, qualification: data.qualification || '', facility: data.facility || '', phone: data.phone || '',
        consultationFee: data.consultationFee, onlineFee: data.onlineFee ?? '', experienceYears: data.experienceYears ?? '',
        languages: data.languages || '', about: data.about || '', modes: modeList(data.consultationModes),
      });
    } catch (e) {
      setMsg({ error: e.response?.status === 404 ? 'No doctor profile is linked to your login yet. Ask a Facility Admin to add one using your email.' : errMsg(e) });
    }
    try { setAppts((await api.get('/api/appointments')).data); } catch { /* shown by profile error */ }
  };
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggleMode = (m) => setForm({ ...form, modes: form.modes.includes(m) ? form.modes.filter((x) => x !== m) : [...form.modes, m] });

  const save = async (e) => {
    e.preventDefault(); setMsg({});
    if (!form.modes.length) return setMsg({ error: 'Offer at least one consultation type' });
    try {
      const { modes, ...rest } = form;
      await api.put(`/api/doctors/${doc.id}`, {
        name: doc.name, email: doc.email, ...rest,
        consultationFee: Number(form.consultationFee),
        onlineFee: form.onlineFee === '' ? null : Number(form.onlineFee),
        experienceYears: form.experienceYears === '' ? null : Number(form.experienceYears),
        consultationModes: modes.join(','),
      });
      setMsg({ ok: 'Profile updated' }); load();
    } catch (err) { setMsg({ error: errMsg(err) }); }
  };

  const booked = appts.filter((a) => a.status === 'BOOKED').sort((a, b) => new Date(a.appointmentTime) - new Date(b.appointmentTime));
  const today = new Date().toDateString();
  const done = appts.filter((a) => a.status === 'COMPLETED');
  return (
    <>
      <PageHead title={doc ? doc.name : 'Doctor dashboard'} sub={doc ? `${doc.specialization}${doc.facility ? ` · ${doc.facility}` : ''}` : 'Manage your profile, availability and consultations.'}
        actions={doc && <Rating value={doc.rating} count={doc.reviewCount} size={16} />} />
      <Alert>{msg.error}</Alert>
      <Alert type="ok">{msg.ok}</Alert>
      <div className="stats">
        <Stat icon="clock" label="Today" value={booked.filter((a) => new Date(a.appointmentTime).toDateString() === today).length} />
        <Stat icon="calendar" tone="amber" label="Awaiting consultation" value={booked.length} />
        <Stat icon="video" tone="blue" label="Video consults booked" value={booked.filter((a) => String(a.consultationMode).toUpperCase() === 'ONLINE').length} />
        <Stat icon="check" tone="green" label="Completed" value={done.length} />
      </div>
      {doc && (
        <>
          <Card title="Upcoming consultations">
            <AppointmentsTable appointments={booked} role="DOCTOR" onChanged={load} />
            <p className="muted">“Complete & prescribe” writes the prescription, e-mails it to the patient and raises the invoice in Billing.</p>
          </Card>
          <Card title="Completed consultations">
            <AppointmentsTable appointments={done.slice(0, 10)} role="DOCTOR" onChanged={load} />
          </Card>
          <AvailabilityManager doctorId={doc.id} title="My availability" />
          <Card title="Profile, consultation types & fees">
            <form className="grid-form" onSubmit={save}>
              <input placeholder="Specialization" value={form.specialization || ''} onChange={set('specialization')} required />
              <input placeholder="Qualification" value={form.qualification || ''} onChange={set('qualification')} />
              <input placeholder="Phone" value={form.phone || ''} onChange={set('phone')} />
              <input type="number" min="0" placeholder="In-person fee (₹)" value={form.consultationFee ?? ''} onChange={set('consultationFee')} required />
              <input type="number" min="0" placeholder="Video fee (₹)" value={form.onlineFee ?? ''} onChange={set('onlineFee')} />
              <input type="number" min="0" placeholder="Years of experience" value={form.experienceYears ?? ''} onChange={set('experienceYears')} />
              <input placeholder="Languages (English, Telugu…)" value={form.languages || ''} onChange={set('languages')} />
              <div className="row">
                <label className="check"><input type="checkbox" checked={form.modes?.includes('ONLINE')} onChange={() => toggleMode('ONLINE')} /> Video consults</label>
                <label className="check"><input type="checkbox" checked={form.modes?.includes('OFFLINE')} onChange={() => toggleMode('OFFLINE')} /> In-person visits</label>
              </div>
              <textarea rows={2} placeholder="About you (shown to patients)" value={form.about || ''} onChange={set('about')} maxLength={500} style={{ gridColumn: '1 / -1' }} />
              <button className="btn primary">Save profile</button>
            </form>
          </Card>
        </>
      )}
    </>
  );
}
