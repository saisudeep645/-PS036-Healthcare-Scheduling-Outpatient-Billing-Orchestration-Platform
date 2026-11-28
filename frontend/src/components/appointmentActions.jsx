import { useState } from 'react';
import api, { errMsg } from '../services/api';
import PrescriptionForm from './PrescriptionForm';
import { Alert, Empty, Modal, fmtDate, fmtDateTime, fmtTime } from './ui';

export const CANCEL = ['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'FACILITY_ADMIN', 'ADMIN', 'SUPER_ADMIN'];
export const RESCHEDULE = ['PATIENT', 'RECEPTIONIST', 'FACILITY_ADMIN', 'ADMIN', 'SUPER_ADMIN'];
export const COMPLETE = ['DOCTOR', 'ADMIN', 'SUPER_ADMIN'];
export const RX_VIEW = ['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'FACILITY_ADMIN', 'ADMIN', 'SUPER_ADMIN'];

/** Cancel / reschedule / complete logic shared by the table (staff, doctors) and the card list (patients). */
export function useAppointmentActions({ role, onChanged }) {
  const [msg, setMsg] = useState('');
  const [target, setTarget] = useState(null);
  const [slots, setSlots] = useState([]);
  const [newSlot, setNewSlot] = useState('');
  const [rxFor, setRxFor] = useState(null);

  const run = async (fn) => {
    setMsg('');
    try { await fn(); onChanged?.(); } catch (e) { setMsg(errMsg(e)); }
  };
  const cancel = (a) => window.confirm('Cancel this appointment?') && run(() => api.patch(`/api/appointments/${a.id}/cancel`));
  const complete = (a) => (role === 'DOCTOR' ? setRxFor(a) : run(() => api.patch(`/api/appointments/${a.id}/complete`)));

  const openReschedule = async (a) => {
    setTarget(a); setNewSlot('');
    try {
      const { data } = await api.get(`/api/doctors/${a.doctorId}/availability`);
      setSlots(data.filter((s) => !s.booked && new Date(`${s.date}T${s.startTime}`) > new Date() && s.id !== a.slotId));
    } catch (e) { setMsg(errMsg(e)); setTarget(null); }
  };
  const reschedule = () =>
    run(async () => {
      await api.patch(`/api/appointments/${target.id}/reschedule`, { newSlotId: Number(newSlot) });
      setTarget(null);
    });

  const modals = (
    <>
      {target && (
        <Modal title={`Reschedule with ${target.doctorName}`} onClose={() => setTarget(null)}>
          <p className="muted">Currently {fmtDateTime(target.appointmentTime)}</p>
          <select value={newSlot} onChange={(e) => setNewSlot(e.target.value)}>
            <option value="">Choose a new slot…</option>
            {slots.map((s) => <option key={s.id} value={s.id}>{fmtDate(s.date)} · {fmtTime(s.startTime)}</option>)}
          </select>
          {slots.length === 0 && <Empty>No other open slots for this doctor.</Empty>}
          <button className="btn primary" disabled={!newSlot} onClick={reschedule}>Move appointment</button>
        </Modal>
      )}
      {rxFor && (
        <PrescriptionForm
          appointment={rxFor}
          onClose={() => setRxFor(null)}
          onDone={() => { setRxFor(null); onChanged?.(); }}
        />
      )}
    </>
  );

  return { msg, setMsg, cancel, complete, openReschedule, modals, alert: <Alert>{msg}</Alert> };
}
