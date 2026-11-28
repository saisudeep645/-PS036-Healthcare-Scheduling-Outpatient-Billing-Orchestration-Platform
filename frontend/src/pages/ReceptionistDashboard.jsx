import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import AppointmentsTable from '../components/AppointmentsTable';
import BookingPanel from '../components/BookingPanel';
import { Alert, Card, PageHead, Stat } from '../components/ui';

export default function ReceptionistDashboard() {
  const [appts, setAppts] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [msg, setMsg] = useState({});
  const [tick, setTick] = useState(0);
  const load = () => api.get('/api/appointments').then((r) => setAppts(r.data)).catch((e) => setMsg({ error: errMsg(e) }));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const register = async (e) => {
    e.preventDefault(); setMsg({});
    try {
      await api.post('/api/users/patients', form);
      setForm({ name: '', email: '', password: '' }); setMsg({ ok: 'Patient registered. They can now be booked below.' });
      setTick((t) => t + 1);
    } catch (err) { setMsg({ error: errMsg(err) }); }
  };

  return (
    <>
      <PageHead title="Front desk" sub="Register patients, book and coordinate appointments." />
      <div className="stats">
        <Stat label="Booked" value={appts.filter((a) => a.status === 'BOOKED').length} />
        <Stat label="Completed" value={appts.filter((a) => a.status === 'COMPLETED').length} />
        <Stat label="Cancelled" value={appts.filter((a) => a.status === 'CANCELLED').length} />
      </div>
      <Card title="Register a patient">
        <form className="grid-form" onSubmit={register}>
          <input placeholder="Patient name" value={form.name} onChange={set('name')} required />
          <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
          <input type="password" pattern="(?=.*[A-Za-z])(?=.*\d).{8,}" title="At least 8 characters, with a letter and a number." placeholder="Temporary password (8+ chars, letter + number)" value={form.password} onChange={set('password')} required />
          <button className="btn primary">Register patient</button>
        </form>
        <Alert>{msg.error}</Alert>
        <Alert type="ok">{msg.ok}</Alert>
      </Card>
      <BookingPanel staff onBooked={load} refreshKey={tick} />
      <Card title="All appointments">
        <AppointmentsTable appointments={appts} role="RECEPTIONIST" onChanged={load} />
      </Card>
    </>
  );
}
