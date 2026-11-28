import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import BillsTable from '../components/BillsTable';
import { Alert, Card, PageHead } from '../components/ui';

export default function Invoices() {
  const { user } = useAuth();
  const [bills, setBills] = useState([]);
  const [err, setErr] = useState('');
  const load = () => api.get('/api/billing/bills').then((r) => setBills(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  return (
    <>
      <PageHead title={user.role === 'PATIENT' ? 'My invoices' : 'Invoices'} sub="Open an invoice to view or print it." />
      <Alert>{err}</Alert>
      <Card><BillsTable bills={bills} role={user.role} onChanged={load} /></Card>
    </>
  );
}
