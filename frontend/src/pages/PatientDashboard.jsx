import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppointmentCards from '../components/AppointmentCards';
import Icon from '../components/icons';
import { Alert, Card, ModeBadge, Stat, firstName, fmtDateTime, fmtMoney } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../services/api';
import { hospitalService } from '../services/hospitalService';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [appts, setAppts] = useState([]);
  const [bills, setBills] = useState([]);
  const [rx, setRx] = useState([]);
  const [hospitals, setHospitals] = useState({});
  const [err, setErr] = useState('');

  const load = async () => {
    const [a, b, p] = await Promise.allSettled([
      api.get('/api/appointments'), api.get('/api/billing/bills'), api.get('/api/appointments/prescriptions'),
    ]);
    if (a.status === 'fulfilled') {
      setAppts(a.value.data);
      const ids = [...new Set(a.value.data.filter((x) => x.hospitalId && x.status === 'BOOKED').map((x) => x.hospitalId))];
      Promise.all(ids.map((id) => hospitalService.get(id).catch(() => null))).then((hs) =>
        setHospitals(Object.fromEntries(hs.filter(Boolean).map((h) => [h.id, h]))));
    } else setErr(errMsg(a.reason));
    if (b.status === 'fulfilled') setBills(b.value.data);
    if (p.status === 'fulfilled') setRx(p.value.data);
  };
  useEffect(() => { load(); }, []);

  const upcoming = appts.filter((x) => x.status === 'BOOKED').sort((a, b) => new Date(a.appointmentTime) - new Date(b.appointmentTime));
  const due = bills.filter((b) => b.paymentStatus === 'PENDING');

  return (
    <>
      <section className="welcome">
        <div>
          <h1>Hello, {firstName(user.name)} 👋</h1>
          <p>How are you feeling today? Find a hospital near you or consult a doctor on video.</p>
        </div>
        <div className="row">
          <Link className="btn light" to="/hospitals"><Icon name="search" size={16} /> Find a hospital</Link>
          <Link className="btn light" to="/hospitals?online=true"><Icon name="video" size={16} /> Video consult</Link>
        </div>
      </section>
      <Alert>{err}</Alert>
      <div className="stats">
        <Stat icon="calendar" label="Upcoming visits" value={upcoming.length} />
        <Stat icon="check" tone="green" label="Completed visits" value={appts.filter((a) => a.status === 'COMPLETED').length} />
        <Stat icon="file" tone="violet" label="Prescriptions" value={rx.length} />
        <Stat icon="card" tone="amber" label="Invoices to pay" value={due.length} />
      </div>

      <section className="care-actions" aria-labelledby="care-actions-title">
        <div className="section-title-row">
          <div>
            <h2 id="care-actions-title">What do you need today?</h2>
            <p className="muted">Get care, manage your health records, and stay on top of your next step.</p>
          </div>
          <span className="care-status"><span className="status-dot" /> Care is available 24/7</span>
        </div>
        <div className="care-action-grid">
          <Link className="care-action teal" to="/hospitals">
            <span className="care-action-icon"><Icon name="search" size={21} /></span>
            <span><strong>Find a specialist</strong><small>Compare verified hospitals and doctors</small></span>
            <Icon name="chevron" size={18} />
          </Link>
          <Link className="care-action blue" to="/hospitals?online=true">
            <span className="care-action-icon"><Icon name="video" size={21} /></span>
            <span><strong>Talk to a doctor online</strong><small>Get expert advice from home</small></span>
            <Icon name="chevron" size={18} />
          </Link>
          <Link className="care-action violet" to="/app/prescriptions">
            <span className="care-action-icon"><Icon name="file" size={21} /></span>
            <span><strong>Open health records</strong><small>Prescriptions in one secure place</small></span>
            <Icon name="chevron" size={18} />
          </Link>
        </div>
      </section>

      <div className="dash-grid">
        <Card title="Upcoming appointments" actions={<Link to="/app/appointments">View all</Link>}>
          <AppointmentCards appointments={upcoming.slice(0, 4)} hospitals={hospitals} onChanged={load}
            empty="No upcoming appointments. Find a hospital to book your first consultation." />
        </Card>
        <div>
          <Card title="Latest prescriptions" actions={<Link to="/app/prescriptions">View all</Link>}>
            {rx.length === 0 ? <p className="empty">Your prescriptions will appear here after a consultation.</p> : (
              <ul className="mini-list">
                {rx.slice(0, 3).map((p) => (
                  <li key={p.id}>
                    <Link to={`/app/prescriptions/${p.appointmentId}`}>
                      <span className="rx-ico sm"><Icon name="pill" size={16} /></span>
                      <span><strong>{p.doctorName}</strong><span className="muted block">{fmtDateTime(p.consultationTime)}</span></span>
                      <ModeBadge mode={p.consultationMode} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Pending invoices" actions={<Link to="/app/invoices">View all</Link>}>
            {due.length === 0 ? <p className="empty">You're all settled. 🎉</p> : (
              <ul className="mini-list">
                {due.slice(0, 3).map((b) => (
                  <li key={b.id}><Link to={`/app/invoices/${b.id}`}><span><strong>{b.doctorName}</strong><span className="muted block">Invoice #{b.id}</span></span><strong>{fmtMoney(b.amount)}</strong></Link></li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <section className="care-safety">
        <div className="safety-icon"><Icon name="shield" size={22} /></div>
        <div>
          <strong>Your care, protected</strong>
          <p className="muted">MediCare keeps your appointments, prescriptions and invoices together so you can focus on getting better.</p>
        </div>
        <Link className="btn small" to="/app/appointments">Review activity <Icon name="arrow" size={14} /></Link>
      </section>
    </>
  );
}
