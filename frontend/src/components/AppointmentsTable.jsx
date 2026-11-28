import { Link } from 'react-router-dom';
import Icon from './icons';
import { CANCEL, COMPLETE, RESCHEDULE, RX_VIEW, useAppointmentActions } from './appointmentActions';
import { Empty, ModeBadge, StatusBadge, fmtDateTime, fmtMoney, isOnline } from './ui';

export default function AppointmentsTable({ appointments, role, onChanged }) {
  const act = useAppointmentActions({ role, onChanged });
  if (!appointments.length) return <Empty>No appointments to show yet.</Empty>;

  return (
    <>
      {act.alert}
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Patient</th><th>Doctor</th><th>When</th><th>Type</th><th>Fee</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <tr key={a.id}>
                <td>{a.id}</td>
                <td>{a.patientName}{a.concern && <><br /><span className="muted">{a.concern}</span></>}</td>
                <td>{a.doctorName}<br /><span className="muted">{a.specialization}{a.facility ? ` · ${a.facility}` : ''}</span></td>
                <td>{fmtDateTime(a.appointmentTime)}</td>
                <td><ModeBadge mode={a.consultationMode} /></td>
                <td>{fmtMoney(a.fee)}</td>
                <td><StatusBadge status={a.status} /></td>
                <td className="actions">
                  {a.status === 'BOOKED' && isOnline(a.consultationMode) && a.meetingLink && ['PATIENT', 'DOCTOR'].includes(role) && (
                    <a className="btn small primary" href={a.meetingLink} target="_blank" rel="noreferrer"><Icon name="video" size={14} /> Join call</a>
                  )}
                  {a.status === 'BOOKED' && COMPLETE.includes(role) && <button className="btn small primary" onClick={() => act.complete(a)}>{role === 'DOCTOR' ? 'Complete & prescribe' : 'Complete'}</button>}
                  {a.status === 'BOOKED' && RESCHEDULE.includes(role) && <button className="btn small" onClick={() => act.openReschedule(a)}>Reschedule</button>}
                  {a.status === 'BOOKED' && CANCEL.includes(role) && <button className="btn small danger" onClick={() => act.cancel(a)}>Cancel</button>}
                  {a.status === 'COMPLETED' && RX_VIEW.includes(role) && <Link className="btn small" to={`/app/prescriptions/${a.id}`}><Icon name="file" size={14} /> Prescription</Link>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {act.modals}
    </>
  );
}
