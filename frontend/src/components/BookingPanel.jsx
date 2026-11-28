import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { Alert, Card, Empty, feeFor, fmtDate, fmtMoney, fmtTime, supportsMode } from './ui';

const inFuture = (s) => new Date(`${s.date}T${s.startTime}`) > new Date();

/** Search doctors -> pick a slot -> book. staff=true lets reception book on behalf of a patient. */
export default function BookingPanel({ staff = false, onBooked, refreshKey }) {
  const [filters, setFilters] = useState({ name: '', specialization: '', facility: '' });
  const [doctors, setDoctors] = useState([]);
  const [doctor, setDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState(null);
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [notes, setNotes] = useState('');
  const [mode, setMode] = useState('OFFLINE');
  const [msg, setMsg] = useState({});

  const search = async (e) => {
    e?.preventDefault();
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const { data } = await api.get('/api/doctors', { params });
      setDoctors(data);
    } catch (err) {
      setMsg({ error: errMsg(err) });
    }
  };

  const loadPatients = () =>
    staff && api.get('/api/users/patients').then((r) => setPatients(r.data)).catch((err) => setMsg({ error: errMsg(err) }));

  const loadSlots = async (d) => {
    try {
      const { data } = await api.get(`/api/doctors/${d.id}/availability`);
      setSlots(data.filter((s) => !s.booked && inFuture(s)));
    } catch (err) {
      setMsg({ error: errMsg(err) });
    }
  };

  useEffect(() => { search(); loadPatients(); }, [refreshKey]);

  const pick = (d) => { setDoctor(d); setMode(supportsMode(d, 'OFFLINE') ? 'OFFLINE' : 'ONLINE'); setSlot(null); setMsg({}); loadSlots(d); };

  const book = async () => {
    setMsg({});
    const body = { slotId: slot.id, notes, consultationMode: mode };
    if (staff) {
      const p = patients.find((x) => String(x.id) === patientId);
      if (!p) return setMsg({ error: 'Choose the patient first' });
      Object.assign(body, { patientId: p.id, patientName: p.name, patientEmail: p.email });
    }
    try {
      await api.post('/api/appointments', body);
      setMsg({ ok: `Booked ${doctor.name} on ${fmtDate(slot.date)} at ${fmtTime(slot.startTime)}` });
      setSlot(null); setNotes('');
      loadSlots(doctor);
      onBooked?.();
    } catch (err) {
      setMsg({ error: errMsg(err) });
      loadSlots(doctor);
    }
  };

  const byDate = slots.reduce((acc, s) => ((acc[s.date] ||= []).push(s), acc), {});

  return (
    <Card title="Book an appointment">
      <form className="filters" onSubmit={search}>
        <input placeholder="Doctor name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
        <input placeholder="Specialization" value={filters.specialization} onChange={(e) => setFilters({ ...filters, specialization: e.target.value })} />
        <input placeholder="Facility" value={filters.facility} onChange={(e) => setFilters({ ...filters, facility: e.target.value })} />
        <button className="btn">Search</button>
      </form>
      <Alert>{msg.error}</Alert>
      <Alert type="ok">{msg.ok}</Alert>

      <div className="split">
        <div className="doctor-list">
          {doctors.length === 0 && <Empty>No doctors match. Try a broader search.</Empty>}
          {doctors.map((d) => (
            <button key={d.id} className={`doctor ${doctor?.id === d.id ? 'selected' : ''}`} onClick={() => pick(d)}>
              <strong>{d.name}</strong>
              <span>{d.specialization} · {d.facility}</span>
              <span className="muted">{d.qualification} · {fmtMoney(d.consultationFee)}{d.rating ? ` · ★ ${d.rating}` : ''}</span>
            </button>
          ))}
        </div>

        <div className="slot-area">
          {!doctor && <Empty>Select a doctor to see open slots.</Empty>}
          {doctor && slots.length === 0 && <Empty>{doctor.name} has no open slots right now.</Empty>}
          {Object.entries(byDate).map(([date, list]) => (
            <div key={date} className="slot-day">
              <h4>{fmtDate(date)}</h4>
              <div className="slots">
                {list.map((s) => (
                  <button key={s.id} className={`slot ${slot?.id === s.id ? 'selected' : ''}`} onClick={() => setSlot(s)}>
                    {fmtTime(s.startTime)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {slot && (
            <div className="confirm">
              {staff && (
                <select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                  <option value="">Select patient…</option>
                  {patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.email})</option>)}
                </select>
              )}
              <select value={mode} onChange={(e) => setMode(e.target.value)} aria-label="Consultation type">
                {supportsMode(doctor, 'OFFLINE') && <option value="OFFLINE">In-person visit — {fmtMoney(feeFor(doctor, 'OFFLINE'))}</option>}
                {supportsMode(doctor, 'ONLINE') && <option value="ONLINE">Video consultation — {fmtMoney(feeFor(doctor, 'ONLINE'))}</option>}
              </select>
              <input placeholder="Reason for visit (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
              <button className="btn primary" onClick={book}>
                Book {fmtDate(slot.date)}, {fmtTime(slot.startTime)}
              </button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
