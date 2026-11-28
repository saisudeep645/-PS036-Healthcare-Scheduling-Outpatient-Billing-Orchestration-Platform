import { Link } from 'react-router-dom';
import Icon from './icons';
import { useAppointmentActions } from './appointmentActions';
import { Avatar, Empty, ModeBadge, StatusBadge, fmtMoney, fmtSoon, isOnline } from './ui';
import { mapsDirections } from '../services/location';

/** Patient-friendly appointment list: join the video call, get directions, reschedule, cancel, open the prescription. */
export default function AppointmentCards({ appointments, hospitals = {}, onChanged, empty = 'Nothing here yet.' }) {
  const act = useAppointmentActions({ role: 'PATIENT', onChanged });
  if (!appointments.length) return <Empty>{empty}</Empty>;
  return (
    <>
      {act.alert}
      <div className="appt-list">
        {appointments.map((a) => {
          const online = isOnline(a.consultationMode);
          const h = hospitals[a.hospitalId];
          const d = new Date(a.appointmentTime);
          return (
            <article className="appt-card" key={a.id}>
              <div className="appt-date" aria-hidden="true">
                <span>{d.toLocaleDateString('en-IN', { month: 'short' })}</span>
                <strong>{d.getDate()}</strong>
              </div>
              <div className="appt-main">
                <div className="row between">
                  <h4>{a.doctorName}</h4>
                  <div className="row"><ModeBadge mode={a.consultationMode} /><StatusBadge status={a.status} /></div>
                </div>
                <p className="muted">{a.specialization}{a.facility ? ` · ${a.facility}` : ''}</p>
                <p><Icon name="clock" size={14} /> {fmtSoon(a.appointmentTime)} <span className="muted">· {fmtMoney(a.fee)}</span></p>
                {a.concern && <p className="muted">For: {a.concern}</p>}
                <div className="row">
                  {a.status === 'BOOKED' && online && a.meetingLink && (
                    <a className="btn small primary" href={a.meetingLink} target="_blank" rel="noreferrer"><Icon name="video" size={14} /> Join video call</a>
                  )}
                  {a.status === 'BOOKED' && !online && h && (
                    <a className="btn small" href={mapsDirections(h)} target="_blank" rel="noreferrer"><Icon name="navigation" size={14} /> Directions</a>
                  )}
                  {a.status === 'BOOKED' && <button className="btn small" onClick={() => act.openReschedule(a)}>Reschedule</button>}
                  {a.status === 'BOOKED' && <button className="btn small danger" onClick={() => act.cancel(a)}>Cancel</button>}
                  {a.status === 'COMPLETED' && <Link className="btn small primary" to={`/app/prescriptions/${a.id}`}><Icon name="file" size={14} /> Prescription</Link>}
                </div>
              </div>
              <Avatar name={a.doctorName} size={48} />
            </article>
          );
        })}
      </div>
      {act.modals}
    </>
  );
}
