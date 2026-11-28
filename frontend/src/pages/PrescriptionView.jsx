import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/icons';
import PrescriptionDoc from '../components/PrescriptionDoc';
import PrescriptionForm from '../components/PrescriptionForm';
import { Alert, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../services/api';
import { hospitalService } from '../services/hospitalService';

export default function PrescriptionView() {
  const { appointmentId } = useParams();
  const { user } = useAuth();
  const [rx, setRx] = useState(null);
  const [hospital, setHospital] = useState(null);
  const [missing, setMissing] = useState(false);
  const [appt, setAppt] = useState(null);
  const [edit, setEdit] = useState(false);
  const [msg, setMsg] = useState({});

  const load = () => {
    setMsg({});
    api.get(`/api/appointments/${appointmentId}/prescription`)
      .then(({ data }) => {
        setRx(data); setMissing(false);
        if (data.hospitalId) hospitalService.get(data.hospitalId).then(setHospital).catch(() => {});
      })
      .catch((e) => {
        if (e.response?.status === 404) setMissing(true);
        else setMsg({ error: errMsg(e) });
      });
    if (user.role === 'DOCTOR') api.get('/api/appointments').then((r) => setAppt(r.data.find((a) => String(a.id) === appointmentId))).catch(() => {});
  };
  useEffect(load, [appointmentId]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async () => {
    setMsg({});
    try {
      const { data } = await api.post(`/api/appointments/${appointmentId}/prescription/send`);
      setMsg(data.emailed ? { ok: data.message } : { error: data.message });
    } catch (e) { setMsg({ error: errMsg(e) }); }
  };

  const back = '/app/prescriptions';
  const canEdit = user.role === 'DOCTOR';

  if (missing) {
    return (
      <>
        <Link className="back no-print" to={back}>← Prescriptions</Link>
        <section className="card empty-state">
          <Icon name="file" size={34} />
          <h3>No prescription yet</h3>
          <p className="muted">The doctor has not issued a prescription for this appointment.</p>
          {canEdit && appt?.status === 'COMPLETED' && <button className="btn primary" onClick={() => setEdit(true)}>Write prescription</button>}
        </section>
        {edit && appt && <PrescriptionForm appointment={appt} mode="edit" onClose={() => setEdit(false)} onDone={() => { setEdit(false); load(); }} />}
      </>
    );
  }
  if (!rx) return <>{msg.error ? <Alert>{msg.error}</Alert> : <Spinner />}</>;

  return (
    <>
      <div className="rx-actions no-print">
        <Link className="back" to={back}>← Prescriptions</Link>
        <div className="row">
          <button className="btn primary" onClick={() => window.print()}><Icon name="printer" size={15} /> Print / Save as PDF</button>
          {user.role === 'PATIENT' && <button className="btn" onClick={send}><Icon name="mail" size={15} /> E-mail me a copy</button>}
          {canEdit && <button className="btn" onClick={() => setEdit(true)}>Edit</button>}
        </div>
      </div>
      <div className="no-print"><Alert>{msg.error}</Alert><Alert type="ok">{msg.ok}</Alert></div>
      <PrescriptionDoc rx={rx} hospital={hospital} />
      {edit && appt && <PrescriptionForm appointment={appt} initial={rx} mode="edit" onClose={() => setEdit(false)} onDone={() => { setEdit(false); load(); }} />}
    </>
  );
}
