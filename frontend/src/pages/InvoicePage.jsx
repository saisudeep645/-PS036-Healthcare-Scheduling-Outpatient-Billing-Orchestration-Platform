import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { Alert, StatusBadge, fmtDate, fmtDateTime, fmtMoney, invoiceNo } from '../components/ui';

export default function InvoicePage() {
  const { id } = useParams();
  const [b, setB] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get(`/api/billing/bills/${id}`).then((r) => setB(r.data)).catch((e) => setErr(errMsg(e))); }, [id]);

  if (err) return <><Alert>{err}</Alert><Link to="/app/invoices">Back to invoices</Link></>;
  if (!b) return <p className="muted">Loading invoice…</p>;

  const subtotal = Number(b.consultationFee) + Number(b.additionalCharges) - Number(b.discount);
  return (
    <>
      <div className="row no-print" style={{ marginBottom: 16 }}>
        <Link to="/app/invoices" className="btn">Back</Link>
        <button className="btn primary" onClick={() => window.print()}>Print invoice</button>
      </div>
      <article className="invoice">
        <header>
          <div><h2>MediCare Health Alliances</h2><p className="muted">Outpatient consultation invoice</p></div>
          <div className="right"><h2>{invoiceNo(b.id)}</h2><p className="muted">Raised {fmtDate(b.createdAt)}</p><StatusBadge status={b.paymentStatus} /></div>
        </header>
        <div className="two-col">
          <div><h4>Billed to</h4><p>{b.patientName}<br /><span className="muted">{b.patientEmail}</span></p></div>
          <div><h4>Consulting doctor</h4><p>{b.doctorName}<br /><span className="muted">Appointment #{b.appointmentId}</span></p></div>
        </div>
        <table>
          <tbody>
            <tr><td>Consultation fee</td><td className="right">{fmtMoney(b.consultationFee)}</td></tr>
            <tr><td>Additional charges</td><td className="right">{fmtMoney(b.additionalCharges)}</td></tr>
            <tr><td>Discount</td><td className="right">− {fmtMoney(b.discount)}</td></tr>
            <tr><td>Subtotal</td><td className="right">{fmtMoney(subtotal)}</td></tr>
            <tr><td>Tax (5%)</td><td className="right">{fmtMoney(b.tax)}</td></tr>
            <tr className="total"><td>Total payable</td><td className="right">{fmtMoney(b.amount)}</td></tr>
          </tbody>
        </table>
        {b.paymentStatus === 'PAID' && <p className="muted">Paid via {b.paymentMethod} on {fmtDateTime(b.paidAt)}</p>}
      </article>
    </>
  );
}
