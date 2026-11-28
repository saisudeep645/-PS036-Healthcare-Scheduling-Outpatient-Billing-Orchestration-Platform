import { fmtDate, fmtDateTime, isOnline } from './ui';

/** The printable medical receipt. Pure presentation: give it a prescription and (optionally) the hospital. */
export default function PrescriptionDoc({ rx, hospital }) {
  const meds = rx.medicines || [];
  return (
    <article className="rx-doc" id="rx-print">
      <header className="rx-doc-head">
        <div>
          <div className="brand dark"><span className="brand-mark">+</span><span>{rx.facility || 'MediCare'}</span></div>
          {hospital && (
            <p className="muted">
              {[hospital.address, hospital.area, hospital.city, hospital.pincode].filter(Boolean).join(', ')}
              {hospital.phone ? ` · Tel ${hospital.phone}` : ''}
            </p>
          )}
        </div>
        <div className="rx-doc-no">
          <span className="muted">Medical receipt / Prescription</span>
          <strong>{rx.receiptNo}</strong>
          <span className="muted">Issued {fmtDateTime(rx.issuedAt)}</span>
        </div>
      </header>

      <section className="rx-info">
        <div><h5>Patient</h5><p><strong>{rx.patientName}</strong></p>{rx.patientEmail && <p className="muted">{rx.patientEmail}</p>}</div>
        <div><h5>Doctor</h5><p><strong>{rx.doctorName}</strong></p><p className="muted">{rx.specialization}</p></div>
        <div>
          <h5>Consultation</h5>
          <p><strong>{isOnline(rx.consultationMode) ? 'Video consultation' : 'In-person visit'}</strong></p>
          <p className="muted">{fmtDateTime(rx.consultationTime)}</p>
        </div>
      </section>

      {rx.diagnosis && <section><h5>Diagnosis</h5><p>{rx.diagnosis}</p></section>}

      <section>
        <h5>℞ Medicines</h5>
        {meds.length === 0 ? <p className="muted">No medicines prescribed.</p> : (
          <table className="rx-table">
            <thead><tr><th>#</th><th>Medicine</th><th>Dose</th><th>How often</th><th>Duration</th><th>Notes</th></tr></thead>
            <tbody>
              {meds.map((m, i) => (
                <tr key={i}><td>{i + 1}</td><td><strong>{m.name}</strong></td><td>{m.dosage || '—'}</td><td>{m.frequency || '—'}</td><td>{m.duration || '—'}</td><td>{m.instructions || '—'}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {rx.tests && <section><h5>Tests advised</h5><p>{rx.tests}</p></section>}
      {rx.advice && <section><h5>Advice</h5><p>{rx.advice}</p></section>}
      {rx.followUpDate && <section><h5>Follow-up</h5><p>Please visit again on <strong>{fmtDate(rx.followUpDate)}</strong>.</p></section>}

      <footer className="rx-sign">
        <p className="muted">This is a computer-generated prescription. Take medicines only as advised. In an emergency visit the nearest hospital.</p>
        <div><span className="sig-line" /><strong>{rx.doctorName}</strong><span className="muted">{rx.specialization}</span></div>
      </footer>
    </article>
  );
}
