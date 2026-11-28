import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/icons';
import { Alert, Empty, ModeBadge, PageHead, Spinner, fmtDateTime } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../services/api';

export default function Prescriptions() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/api/appointments/prescriptions').then((r) => setRows(r.data)).catch((e) => { setErr(errMsg(e)); setRows([]); }); }, []);
  const mine = user.role === 'PATIENT';

  return (
    <>
      <PageHead title={mine ? 'My prescriptions' : 'Prescriptions'} sub={mine ? 'Medical receipts from your video and in-person consultations. Open one to print or save it as PDF.' : 'Prescriptions issued after consultations.'} />
      <Alert>{err}</Alert>
      {rows === null ? <Spinner /> : rows.length === 0 ? (
        <section className="card"><Empty>No prescriptions yet. They appear here as soon as a doctor completes a consultation and issues one.</Empty></section>
      ) : (
        <div className="rx-list">
          {rows.map((p) => (
            <article className="rx-card" key={p.id}>
              <span className="rx-ico"><Icon name="pill" size={22} /></span>
              <div className="rx-main">
                <div className="row between">
                  <h4>{p.receiptNo}</h4>
                  <ModeBadge mode={p.consultationMode} />
                </div>
                <p>{mine ? p.doctorName : `${p.patientName} · ${p.doctorName}`} <span className="muted">· {p.specialization}</span></p>
                <p className="muted">{fmtDateTime(p.consultationTime)}{p.facility ? ` · ${p.facility}` : ''}</p>
                {p.diagnosis && <p className="rx-diag">{p.diagnosis}</p>}
                <p className="muted small-t">{p.medicines?.length || 0} medicine(s){p.emailedAt ? ' · e-mailed to patient' : ''}</p>
              </div>
              <Link className="btn small primary" to={`/app/prescriptions/${p.appointmentId}`}>View</Link>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
