import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../components/icons';
import { Alert, Avatar, Rating, Spinner, feeFor, fmtDate, fmtDateTime, fmtMoney, fmtTime, isOnline, supportsMode } from '../components/ui';
import api, { errMsg } from '../services/api';
import { hospitalService } from '../services/hospitalService';
import { mapsDirections } from '../services/location';

const future = (s) => new Date(`${s.date}T${s.startTime}`) > new Date();
const part = (t) => (t < '12:00' ? 'Morning' : t < '17:00' ? 'Afternoon' : 'Evening');

/** .ics file so the patient can add the appointment to their phone / Google / Outlook calendar. */
export function downloadIcs(a, hospital) {
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const start = new Date(a.appointmentTime);
  const end = new Date(start.getTime() + 30 * 60000);
  const where = isOnline(a.consultationMode) ? a.meetingLink : [a.facility, hospital?.address, hospital?.city].filter(Boolean).join(', ');
  const esc = (s) => String(s || '').replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MediCare//EN', 'BEGIN:VEVENT',
    `UID:medicare-${a.id}@medicare`, `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(`${isOnline(a.consultationMode) ? 'Video consult' : 'Visit'} - ${a.doctorName}`)}`,
    `LOCATION:${esc(where)}`, `DESCRIPTION:${esc(`${a.specialization} appointment #${a.id}`)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const link = document.createElement('a');
  link.href = url; link.download = `medicare-appointment-${a.id}.ics`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function BookAppointment() {
  const { doctorId } = useParams();
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [hospital, setHospital] = useState(null);
  const [slots, setSlots] = useState(null);
  const [mode, setMode] = useState(sp.get('mode') === 'ONLINE' ? 'ONLINE' : 'OFFLINE');
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState(null);
  const [concern, setConcern] = useState(sp.get('concern') || '');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);

  const loadSlots = () =>
    api.get(`/api/doctors/${doctorId}/availability`)
      .then((r) => setSlots(r.data.filter((s) => !s.booked && future(s))))
      .catch((e) => { setErr(errMsg(e)); setSlots([]); });

  useEffect(() => {
    api.get(`/api/doctors/${doctorId}`)
      .then(({ data }) => {
        setDoctor(data);
        if (!supportsMode(data, mode)) setMode(supportsMode(data, 'OFFLINE') ? 'OFFLINE' : 'ONLINE');
        if (data.hospitalId) hospitalService.get(data.hospitalId).then(setHospital).catch(() => {});
      })
      .catch((e) => setErr(errMsg(e)));
    loadSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId]);

  const byDate = useMemo(() => (slots || []).reduce((acc, s) => ((acc[s.date] ||= []).push(s), acc), {}), [slots]);
  const dates = Object.keys(byDate).sort();
  useEffect(() => { if (dates.length && !byDate[date]) { setDate(dates[0]); setSlot(null); } }, [slots]); // eslint-disable-line react-hooks/exhaustive-deps

  const confirm = async () => {
    setErr(''); setBusy(true);
    try {
      const { data } = await api.post('/api/appointments', { slotId: slot.id, consultationMode: mode, concern: concern.trim() || null, notes: notes.trim() || null });
      setDone(data);
    } catch (e) {
      setErr(errMsg(e)); setSlot(null); loadSlots();
    } finally { setBusy(false); }
  };

  if (err && !doctor) return <main className="book-page"><Alert>{err}</Alert><Link to="/hospitals">← Find hospitals</Link></main>;
  if (!doctor || slots === null) return <main className="book-page"><Spinner /></main>;

  if (done) return <BookingDone a={done} hospital={hospital} onDash={() => navigate('/app/patient')} />;

  const fee = feeFor(doctor, mode);
  const list = byDate[date] || [];
  const groups = ['Morning', 'Afternoon', 'Evening'].map((g) => [g, list.filter((s) => part(s.startTime) === g)]).filter(([, l]) => l.length);

  return (
    <main className="book-page">
      <Link className="back" to={doctor.hospitalId ? `/hospitals/${doctor.hospitalId}` : '/hospitals'}>← Back</Link>
      <div className="book-grid">
        <div className="book-main">
          <section className="card doc-head">
            <Avatar name={doctor.name} size={64} />
            <div>
              <h1>{doctor.name}</h1>
              <p className="muted">{doctor.specialization}{doctor.qualification ? ` · ${doctor.qualification}` : ''}</p>
              <div className="hosp-meta">
                <Rating value={doctor.rating} count={doctor.reviewCount} />
                {doctor.experienceYears ? <span className="muted">{doctor.experienceYears} yrs experience</span> : null}
                {doctor.facility && <span className="muted"><Icon name="building" size={13} /> {doctor.facility}</span>}
              </div>
            </div>
          </section>

          <section className="card">
            <h3 className="step-title"><span>1</span> How would you like to consult?</h3>
            <div className="mode-pick">
              <button type="button" disabled={!supportsMode(doctor, 'ONLINE')} className={mode === 'ONLINE' ? 'on' : ''} onClick={() => setMode('ONLINE')}>
                <Icon name="video" size={22} />
                <strong>Video consultation</strong>
                <span className="muted">From home · link sent after booking</span>
                <b>{fmtMoney(feeFor(doctor, 'ONLINE')).replace('.00', '')}</b>
              </button>
              <button type="button" disabled={!supportsMode(doctor, 'OFFLINE')} className={mode === 'OFFLINE' ? 'on' : ''} onClick={() => setMode('OFFLINE')}>
                <Icon name="building" size={22} />
                <strong>Hospital visit</strong>
                <span className="muted">{doctor.facility || 'At the hospital'}</span>
                <b>{fmtMoney(feeFor(doctor, 'OFFLINE')).replace('.00', '')}</b>
              </button>
            </div>
          </section>

          <section className="card">
            <h3 className="step-title"><span>2</span> Choose date & time</h3>
            {dates.length === 0 ? <p className="empty">{doctor.name} has no open slots right now. Please check again later.</p> : (
              <>
                <div className="date-strip" role="tablist">
                  {dates.map((d) => {
                    const dt = new Date(`${d}T00:00:00`);
                    return (
                      <button key={d} role="tab" aria-selected={d === date} className={d === date ? 'on' : ''} onClick={() => { setDate(d); setSlot(null); }}>
                        <span>{dt.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                        <strong>{dt.getDate()}</strong>
                        <span>{dt.toLocaleDateString('en-IN', { month: 'short' })}</span>
                        <em>{byDate[d].length} slots</em>
                      </button>
                    );
                  })}
                </div>
                {groups.map(([g, l]) => (
                  <div key={g} className="slot-day">
                    <h4>{g}</h4>
                    <div className="slots">
                      {l.map((s) => (
                        <button key={s.id} className={`slot ${slot?.id === s.id ? 'selected' : ''}`} onClick={() => setSlot(s)}>{fmtTime(s.startTime)}</button>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </section>

          <section className="card">
            <h3 className="step-title"><span>3</span> Tell the doctor why you're visiting</h3>
            <label>Disease / symptoms
              <input value={concern} onChange={(e) => setConcern(e.target.value)} maxLength={300} placeholder="e.g. Chest discomfort since 2 days" />
            </label>
            <label>Anything else? (optional)
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="Existing conditions, allergies, medicines you take…" />
            </label>
          </section>
        </div>

        <aside className="book-summary card">
          <h3>Booking summary</h3>
          <dl>
            <dt>Doctor</dt><dd>{doctor.name}</dd>
            <dt>Type</dt><dd>{isOnline(mode) ? 'Video consultation' : 'Hospital visit'}</dd>
            <dt>When</dt><dd>{slot ? `${fmtDate(slot.date)}, ${fmtTime(slot.startTime)}` : <span className="muted">Select a slot</span>}</dd>
            {!isOnline(mode) && doctor.facility && <><dt>Where</dt><dd>{doctor.facility}</dd></>}
            <dt>Fee</dt><dd className="fee">{fmtMoney(fee)}</dd>
          </dl>
          <Alert>{err}</Alert>
          <button className="btn primary wide big" disabled={!slot || busy} onClick={confirm}>{busy ? 'Booking…' : 'Confirm booking'}</button>
          <p className="muted small-t"><Icon name="file" size={13} /> Your prescription will be sent to your account and e-mail after the consultation. The fee is invoiced after the visit.</p>
        </aside>
      </div>
    </main>
  );
}

function BookingDone({ a, hospital, onDash }) {
  const online = isOnline(a.consultationMode);
  return (
    <main className="book-page narrow">
      <section className="card done-card">
        <span className="done-ico"><Icon name="check" size={34} /></span>
        <h1>Appointment confirmed</h1>
        <p className="muted">Booking #{a.id} · a confirmation was sent to your notifications{a.patientEmail ? ' and e-mail' : ''}.</p>
        <dl className="done-grid">
          <div><dt>Doctor</dt><dd>{a.doctorName}<br /><span className="muted">{a.specialization}</span></dd></div>
          <div><dt>When</dt><dd>{fmtDateTime(a.appointmentTime)}</dd></div>
          <div><dt>Type</dt><dd>{online ? 'Video consultation' : 'Hospital visit'}</dd></div>
          <div><dt>Fee</dt><dd>{fmtMoney(a.fee)}</dd></div>
        </dl>
        {online ? (
          <div className="callout blue">
            <Icon name="video" size={20} />
            <div>
              <strong>Your video room</strong>
              <p className="muted">Open this link at appointment time — works in any browser, no app needed. Join a few minutes early and check your camera and microphone.</p>
              <a className="btn primary" href={a.meetingLink} target="_blank" rel="noreferrer">Open video room</a>
              <code className="link-code">{a.meetingLink}</code>
            </div>
          </div>
        ) : (
          <div className="callout green">
            <Icon name="building" size={20} />
            <div>
              <strong>{a.facility}</strong>
              <p className="muted">{hospital ? [hospital.address, hospital.area, hospital.city].filter(Boolean).join(', ') : 'Please arrive 10 minutes early.'}</p>
              {hospital && <a className="btn" href={mapsDirections(hospital)} target="_blank" rel="noreferrer"><Icon name="navigation" size={15} /> Get directions</a>}
            </div>
          </div>
        )}
        <div className="callout">
          <Icon name="file" size={20} />
          <div><strong>What happens next</strong>
            <p className="muted">After your consultation the doctor issues your prescription. It appears under <em>Prescriptions</em> and is e-mailed to you — print it or save it as PDF anytime.</p></div>
        </div>
        <div className="row center">
          <button className="btn" onClick={() => downloadIcs(a, hospital)}><Icon name="calendar" size={15} /> Add to calendar</button>
          <button className="btn primary" onClick={onDash}>Go to my dashboard</button>
        </div>
      </section>
    </main>
  );
}
