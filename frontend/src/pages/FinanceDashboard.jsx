import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import BillsTable from '../components/BillsTable';
import { Alert, Card, Empty, PageHead, Stat, fmtMoney } from '../components/ui';

function Bars({ data }) {
  const entries = Object.entries(data || {});
  if (!entries.length) return <Empty>No paid invoices yet.</Empty>;
  const max = Math.max(...entries.map(([, v]) => Number(v)));
  return (
    <div className="bars">
      {entries.map(([k, v]) => (
        <div key={k} className="bar-row">
          <span>{k}</span>
          <div className="bar"><i style={{ width: `${(Number(v) / max) * 100}%` }} /></div>
          <strong>{fmtMoney(v)}</strong>
        </div>
      ))}
    </div>
  );
}

export default function FinanceDashboard() {
  const [sum, setSum] = useState(null);
  const [bills, setBills] = useState([]);
  const [err, setErr] = useState('');
  const load = async () => {
    try {
      const [s, b] = await Promise.all([api.get('/api/billing/reports/summary'), api.get('/api/billing/bills')]);
      setSum(s.data); setBills(b.data);
    } catch (e) { setErr(errMsg(e)); }
  };
  useEffect(() => { load(); }, []);

  return (
    <>
      <PageHead title="Finance overview" sub="Revenue, outstanding payments and billing adjustments." />
      <Alert>{err}</Alert>
      {sum && (
        <>
          <div className="stats">
            <Stat label="Revenue collected" value={fmtMoney(sum.totalRevenue)} />
            <Stat label="Outstanding" value={fmtMoney(sum.outstandingAmount)} />
            <Stat label="Invoices paid / pending" value={`${sum.paidCount} / ${sum.pendingCount}`} />
          </div>
          <div className="two-col">
            <Card title="Revenue by month"><Bars data={sum.revenueByMonth} /></Card>
            <Card title="Revenue by doctor"><Bars data={sum.revenueByDoctor} /></Card>
          </div>
        </>
      )}
      <Card title="All invoices"><BillsTable bills={bills} role="FINANCE_MANAGER" onChanged={load} /></Card>
    </>
  );
}
