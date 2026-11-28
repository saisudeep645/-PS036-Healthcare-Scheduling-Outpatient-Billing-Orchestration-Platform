import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/icons';
import LocationBar from '../components/LocationBar';
import { HospitalCard } from '../components/Hospital';
import { Alert, Spinner } from '../components/ui';
import { errMsg } from '../services/api';
import { FALLBACK_CONDITIONS, hospitalService } from '../services/hospitalService';
import { usePatientLocation } from '../services/location';

const STEPS = [
  ['search', 'Search & compare', 'Search by disease, doctor or hospital. Sort by rating or distance from you.'],
  ['video', 'Video or in-person', 'Consult from home on a video call, or visit the hospital — you choose per booking.'],
  ['calendar', 'Pick a slot', 'See live availability and book in seconds. Reschedule or cancel anytime.'],
  ['file', 'Get your prescription', 'Your medical receipt reaches you in the app and by e-mail, ready to print.'],
];

export default function Home() {
  const navigate = useNavigate();
  const geo = usePatientLocation();
  const { loc } = geo;
  const [q, setQ] = useState('');
  const [conditions, setConditions] = useState(FALLBACK_CONDITIONS);
  const [top, setTop] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { hospitalService.diseases().then(setConditions).catch(() => {}); }, []);
  useEffect(() => {
    setTop(null);
    hospitalService.search({ lat: loc?.lat, lng: loc?.lng, sort: loc ? 'nearest' : 'rating' })
      .then((r) => setTop(r.slice(0, 3)))
      .catch((e) => { setErr(errMsg(e)); setTop([]); });
  }, [loc?.lat, loc?.lng]);

  const go = (e) => {
    e.preventDefault();
    navigate(`/hospitals?${new URLSearchParams(q.trim() ? { disease: q.trim() } : {})}`);
  };

  return (
    <main>
      <section className="hero">
        <div className="hero-in">
          <span className="eyebrow"><Icon name="shield" size={14} /> Trusted hospitals · Verified doctors</span>
          <h1>Find the right hospital.<br />Consult <em>online</em> or <em>in person</em>.</h1>
          <p>Search by disease, compare ratings and distance, book a slot and receive your prescription digitally — all in one place.</p>
          <form className="hero-search" onSubmit={go}>
            <Icon name="search" size={20} />
            <input
              list="cond-list"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search a disease or symptom — e.g. chest pain, diabetes, skin allergy"
              aria-label="Search disease or symptom"
            />
            <datalist id="cond-list">{conditions.map((c) => <option key={c.name} value={c.specialization} label={c.name} />)}</datalist>
            <button className="btn primary">Find hospitals</button>
          </form>
          <LocationBar geo={geo} />
          <div className="hero-actions">
            <Link className="btn light" to="/hospitals?online=true"><Icon name="video" size={16} /> Video consultation</Link>
            <Link className="btn light" to="/hospitals?emergency=true"><Icon name="zap" size={16} /> 24x7 emergency</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-in">
          <h2>Search by condition</h2>
          <p className="muted">Pick what you're dealing with and we'll show hospitals that treat it.</p>
          <div className="cond-grid">
            {conditions.map((c) => (
              <Link key={c.name} className="cond" to={`/hospitals?${new URLSearchParams({ specialization: c.specialization })}`}>
                <span className="cond-ico">{c.icon}</span>
                <strong>{c.name}</strong>
                <span className="muted">{c.specialization}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="section-in">
          <div className="row between">
            <div>
              <h2>{loc ? 'Hospitals near you' : 'Featured hospitals'}</h2>
              <p className="muted">{loc ? `Closest hospitals to ${loc.label}.` : 'Set your location to see the nearest ones first.'}</p>
            </div>
            <Link className="btn" to="/hospitals">See all <Icon name="arrow" size={15} /></Link>
          </div>
          <Alert>{err}</Alert>
          {top === null ? <Spinner /> : top.length === 0 ? <p className="empty">No hospitals are listed yet. An administrator can add hospitals and doctors from the Control centre.</p> : (
            <div className="hosp-grid">{top.map((h) => <HospitalCard key={h.id} h={h} />)}</div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-in">
          <h2>How MediCare works</h2>
          <div className="steps">
            {STEPS.map(([icon, title, text], i) => (
              <div className="step" key={title}>
                <span className="step-n">{i + 1}</span>
                <span className="step-ico"><Icon name={icon} size={22} /></span>
                <h4>{title}</h4>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section cta">
        <div className="section-in cta-in">
          <div>
            <h2>Your prescription, wherever you consult</h2>
            <p>Whether you see the doctor on video or at the hospital, the medical receipt is delivered to your account and inbox — view it, print it or save it as PDF anytime.</p>
          </div>
          <Link className="btn light big" to="/register">Create free account</Link>
        </div>
      </section>
    </main>
  );
}
