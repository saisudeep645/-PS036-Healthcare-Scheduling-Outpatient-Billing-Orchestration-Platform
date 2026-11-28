import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { Alert, Empty, Modal, StatusBadge, fmtDate, fmtMoney, invoiceNo } from './ui';

const PAY = ['PATIENT', 'BILLING', 'FINANCE_MANAGER', 'ADMIN', 'SUPER_ADMIN'];
const ADJUST = ['BILLING', 'FINANCE_MANAGER', 'ADMIN', 'SUPER_ADMIN'];

export default function BillsTable({ bills, role, onChanged }) {
  const [msg, setMsg] = useState('');
  const [pay, setPay] = useState(null);
  const [method, setMethod] = useState('UPI');
  const [adj, setAdj] = useState(null);
  const [form, setForm] = useState({ additionalCharges: 0, discount: 0 });

  const run = async (fn) => {
    setMsg('');
    try { await fn(); onChanged?.(); } catch (e) { setMsg(errMsg(e)); }
  };
  const doPay = () => run(async () => {
    await api.patch(`/api/billing/bills/${pay.id}/payment`, { paymentStatus: 'PAID', paymentMethod: method });
    setPay(null);
  });
  const voidBill = (b) => window.confirm(`Cancel ${invoiceNo(b.id)}?`) &&
    run(() => api.patch(`/api/billing/bills/${b.id}/payment`, { paymentStatus: 'CANCELLED' }));
  const openAdjust = (b) => { setAdj(b); setForm({ additionalCharges: b.additionalCharges, discount: b.discount }); };
  const doAdjust = () => run(async () => {
    await api.patch(`/api/billing/bills/${adj.id}/adjust`, {
      additionalCharges: Number(form.additionalCharges), discount: Number(form.discount),
    });
    setAdj(null);
  });

  if (!bills.length) return <Empty>No invoices yet. They appear here once a consultation is completed.</Empty>;

  return (
    <>
      <Alert>{msg}</Alert>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Invoice</th><th>Patient</th><th>Doctor</th><th>Amount</th><th>Status</th><th>Raised</th><th></th></tr>
          </thead>
          <tbody>
            {bills.map((b) => (
              <tr key={b.id}>
                <td><Link to={`/app/invoices/${b.id}`}>{invoiceNo(b.id)}</Link></td>
                <td>{b.patientName}</td>
                <td>{b.doctorName}</td>
                <td>{fmtMoney(b.amount)}</td>
                <td><StatusBadge status={b.paymentStatus} /></td>
                <td>{fmtDate(b.createdAt)}</td>
                <td className="actions">
                  {b.paymentStatus === 'PENDING' && PAY.includes(role) && (
                    <button className="btn small primary" onClick={() => setPay(b)}>{role === 'PATIENT' ? 'Pay now' : 'Record payment'}</button>
                  )}
                  {b.paymentStatus === 'PENDING' && ADJUST.includes(role) && <button className="btn small" onClick={() => openAdjust(b)}>Adjust</button>}
                  {b.paymentStatus === 'PENDING' && ADJUST.includes(role) && <button className="btn small danger" onClick={() => voidBill(b)}>Cancel</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pay && (
        <Modal title={`${invoiceNo(pay.id)} · ${fmtMoney(pay.amount)}`} onClose={() => setPay(null)}>
          <label>Payment method
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              {['UPI', 'Card', 'Net Banking', 'Cash'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <button className="btn primary" onClick={doPay}>Confirm payment</button>
        </Modal>
      )}
      {adj && (
        <Modal title={`Adjust ${invoiceNo(adj.id)}`} onClose={() => setAdj(null)}>
          <label>Additional charges (₹)
            <input type="number" min="0" step="0.01" value={form.additionalCharges} onChange={(e) => setForm({ ...form, additionalCharges: e.target.value })} />
          </label>
          <label>Discount (₹)
            <input type="number" min="0" step="0.01" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} />
          </label>
          <p className="muted">5% tax is recalculated automatically.</p>
          <button className="btn primary" onClick={doAdjust}>Save changes</button>
        </Modal>
      )}
    </>
  );
}
