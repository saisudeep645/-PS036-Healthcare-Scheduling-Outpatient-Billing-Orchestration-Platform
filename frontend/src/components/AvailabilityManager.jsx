import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { Alert, Card, Empty, fmtDate, fmtTime } from './ui';

const pad = (n) => String(n).padStart(2, '0');
const isoLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => isoLocal(new Date());
const DAYS = [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 7]];

export default function AvailabilityManager({ doctorId, title = 'Availability' }) {
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ date: today(), startTime: '09:00', endTime: '13:00', slotMinutes: 30 });
  const [repeat, setRepeat] = useState(false);
  const [until, setUntil] = useState('');
  const [days, setDays] = useState([1, 2, 3, 4, 5, 6]);
  const [msg, setMsg] = useState({});

  const load = () =>
    api.get(`/api/doctors/${doctorId}/availability`).then((r) => setSlots(r.data)).catch((e) => setMsg({ error: errMsg(e) }));
  useEffect(() => { load(); }, [doctorId]);

  const toggleDay = (n) => setDays((d) => (d.includes(n) ? d.filter((x) => x !== n) : [...d, n]));

  const add = async (e) => {
    e.preventDefault(); setMsg({});
    const body = { ...form, slotMinutes: Number(form.slotMinutes) };
    if (repeat) {
      if (!until) return setMsg({ error: 'Choose the last date for the repeating schedule.' });
      if (!days.length) return setMsg({ error: 'Choose at least one weekday.' });
      body.untilDate = until;
      body.weekdays = days;
    }
    try {
      const { data } = await api.post(`/api/doctors/${doctorId}/availability`, body);
      setMsg({ ok: `${data.length} slots added` });
      load();
    } catch (err) { setMsg({ error: errMsg(err) }); }
  };
  const remove = async (s) => {
    setMsg({});
    try { await api.delete(`/api/doctors/${doctorId}/availability/${s.id}`); load(); }
    catch (err) { setMsg({ error: errMsg(err) }); }
  };

  const byDate = slots.reduce((acc, s) => ((acc[s.date] ||= []).push(s), acc), {});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <Card title={title}>
      <form onSubmit={add}>
        <div className="filters">
          <input type="date" min={today()} value={form.date} onChange={set('date')} required aria-label={repeat ? 'From date' : 'Date'} />
          <input type="time" value={form.startTime} onChange={set('startTime')} required aria-label="Start time" />
          <input type="time" value={form.endTime} onChange={set('endTime')} required aria-label="End time" />
          <select value={form.slotMinutes} onChange={set('slotMinutes')} aria-label="Slot length">
            {[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min slots</option>)}
          </select>
        </div>
        <label className="check"><input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} /> Repeat on selected weekdays</label>
        {repeat && (
          <div className="loc-box">
            <div className="chips">
              {DAYS.map(([label, n]) => (
                <button key={n} type="button" className={`chip ${days.includes(n) ? 'chip-on' : ''}`} onClick={() => toggleDay(n)}>{label}</button>
              ))}
            </div>
            <label>Repeat until
              <input type="date" min={form.date} value={until} onChange={(e) => setUntil(e.target.value)} />
            </label>
            <span className="muted">Up to 90 days at a time. Existing slots are left untouched.</span>
          </div>
        )}
        <button className="btn primary" style={{ marginTop: 10 }}>Add slots</button>
      </form>
      <Alert>{msg.error}</Alert>
      <Alert type="ok">{msg.ok}</Alert>
      {slots.length === 0 && <Empty>No upcoming slots. Add a block of time above so patients can book.</Empty>}
      {Object.entries(byDate).map(([date, list]) => (
        <div key={date} className="slot-day">
          <h4>{fmtDate(date)}</h4>
          <div className="slots">
            {list.map((s) => (
              <span key={s.id} className={`slot static ${s.booked ? 'booked' : ''}`}>
                {fmtTime(s.startTime)}
                {s.booked ? <em>booked</em> : <button aria-label="Remove slot" onClick={() => remove(s)}>×</button>}
              </span>
            ))}
          </div>
        </div>
      ))}
    </Card>
  );
}
