import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import BillsTable from '../components/BillsTable';
import { Alert, Card, Empty, Modal, PageHead, Stat, fmtDateTime, fmtMoney } from '../components/ui';

export default function BillingDashboard() {
  const [bills, setBills] = useState([]);
  const [appts, setAppts] = useState([]);
  const [gen, setGen] = useState(null);
  const [form, setForm] = useState({ additionalCharges: 0, discount: 0 });
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const [b, a] = await Promise.all([api.get('/api/billing/bills'), api.get('/api/appointments')]);
      setBills(b.data); setAppts(a.data);
    } catch (e) { setErr(errMsg(e)); }
  };
  useEffect(() => { load(); }, []);

  const billed = new Set(bills.map((b) => b.appointmentId));
  const awaiting = appts.filter((a) => a.status === 'COMPLETED' && !billed.has(a.id));

  const generate = async () => {
    setErr('');
    try {
      await api.post('/api/billing/bills', {
        appointmentId: gen.id, patientId: gen.patientId, patientName: gen.patientName, patientEmail: gen.patientEmail,
        doctorName: gen.doctorName, consultationFee: gen.fee,
        additionalCharges: Number(form.additionalCharges), discount: Number(form.discount),
      });
      setGen(null); load();
    } catch (e) { setErr(errMsg(e)); }
  };

  return (
    <>
      <PageHead title="Billing desk" sub="Generate invoices, adjust charges and record payments." />
      <Alert>{err}</Alert>
      <div className="stats">
        <Stat label="Awaiting invoice" value={awaiting.length} />
        <Stat label="Pending payment" value={bills.filter((b) => b.paymentStatus === 'PENDING').length} />
        <Stat label="Collected" value={fmtMoney(bills.filter((b) => b.paymentStatus === 'PAID').reduce((s, b) => s + Number(b.amount), 0))} />
      </div>
      <Card title="Completed consultations without an invoice">
        {awaiting.length === 0 ? <Empty>Everything completed has been invoiced.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Patient</th><th>Doctor</th><th>Seen on</th><th>Fee</th><th></th></tr></thead>
            <tbody>{awaiting.map((a) => (
              <tr key={a.id}><td>{a.patientName}</td><td>{a.doctorName}</td><td>{fmtDateTime(a.appointmentTime)}</td><td>{fmtMoney(a.fee)}</td>
                <td className="actions"><button className="btn small primary" onClick={() => { setGen(a); setForm({ additionalCharges: 0, discount: 0 }); }}>Generate invoice</button></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      <Card title="Invoices"><BillsTable bills={bills} role="BILLING" onChanged={load} /></Card>
      {gen && (
        <Modal title={`Invoice for ${gen.patientName}`} onClose={() => setGen(null)}>
          <p className="muted">Consultation fee {fmtMoney(gen.fee)} · 5% tax added automatically</p>
          <label>Additional charges (₹)<input type="number" min="0" value={form.additionalCharges} onChange={(e) => setForm({ ...form, additionalCharges: e.target.value })} /></label>
          <label>Discount (₹)<input type="number" min="0" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} /></label>
          <button className="btn primary" onClick={generate}>Generate invoice</button>
        </Modal>
      )}
    </>
  );
}
