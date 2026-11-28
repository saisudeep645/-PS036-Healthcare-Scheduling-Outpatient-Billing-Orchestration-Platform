import { useEffect, useState } from 'react';
import AppointmentCards from '../components/AppointmentCards';
import AppointmentsTable from '../components/AppointmentsTable';
import { Alert, Card, PageHead } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../services/api';
import { hospitalService } from '../services/hospitalService';

export default function MyAppointments() {
  const { user } = useAuth();
  const [appts, setAppts] = useState([]);
  const [hospitals, setHospitals] = useState({});
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');
  const load = () =>
    api.get('/api/appointments').then((r) => {
      setAppts(r.data);
      const ids = [...new Set(r.data.filter((x) => x.hospitalId && x.status === 'BOOKED').map((x) => x.hospitalId))];
      Promise.all(ids.map((id) => hospitalService.get(id).catch(() => null))).then((hs) =>
        setHospitals(Object.fromEntries(hs.filter(Boolean).map((h) => [h.id, h]))));
    }).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  const shown = status ? appts.filter((a) => a.status === status) : appts;
  const titles = { PATIENT: 'My appointments', DOCTOR: 'My consultations' };
  return (
    <>
      <PageHead title={titles[user.role] || 'Appointments'} sub="Video and in-person appointments — join, view prescriptions, reschedule or cancel." />
      <Alert>{err}</Alert>
      <Card actions={
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option><option>BOOKED</option><option>COMPLETED</option><option>CANCELLED</option>
        </select>}>
        {user.role === 'PATIENT'
          ? <AppointmentCards appointments={shown} hospitals={hospitals} onChanged={load} empty="No appointments yet." />
          : <AppointmentsTable appointments={shown} role={user.role} onChanged={load} />}
      </Card>
    </>
  );
}
