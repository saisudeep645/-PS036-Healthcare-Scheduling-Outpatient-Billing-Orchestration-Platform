import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/icons';
import { DoctorCard } from '../components/Hospital';
import { Alert, Avatar, Rating, Spinner, fmtDistance } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import { hospitalService } from '../services/hospitalService';
import { mapsDirections, usePatientLocation } from '../services/location';

export default function HospitalDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { loc } = usePatientLocation();
  const [h, setH] = useState(null);
  const [docs, setDocs] = useState(null);
  const [spec, setSpec] = useState('');
  const [mode, setMode] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    setErr('');
    hospitalService.get(id, loc).then(setH).catch((e) => setErr(errMsg(e)));
  }, [id, loc?.lat, loc?.lng]);
  useEffect(() => {
    setDocs(null);
    hospitalService.doctors(id, { specialization: spec, mode }).then(setDocs).catch((e) => { setErr(errMsg(e)); setDocs([]); });
  }, [id, spec, mode]);

  if (err && !h) return <main className="section-in"><Alert>{err}</Alert><Link to="/hospitals">← Back to search</Link></main>;
  if (!h) return <main className="section-in"><Spinner /></main>;
  const canBook = user?.role === 'PATIENT';

  return (
    <main>
      <section className="hd-hero">
        <div className="section-in">
          <Link to="/hospitals" className="back">← All hospitals</Link>
          <div className="hd-card">
            <Avatar name={h.name} size={84} square />
            <div className="hd-main">
              <h1>{h.name}</h1>
              <p className="muted"><Icon name="pin" size={14} /> {[h.address, h.area, h.city, h.pincode].filter(Boolean).join(', ')}</p>
              <div className="hosp-meta">
                <Rating value={h.rating} count={h.reviewCount} size={16} />
                <span className="muted">{h.type}</span>
                {h.distanceKm != null && <span className="dist"><Icon name="navigation" size={13} /> {fmtDistance(h.distanceKm)} away</span>}
                {h.emergency24x7 && <span className="pill pill-red"><Icon name="zap" size={12} /> 24x7 Emergency</span>}
                {h.onlineAvailable && <span className="pill pill-blue"><Icon name="video" size={12} /> Video consult</span>}
              </div>
              {h.about && <p>{h.about}</p>}
              <div className="hd-facts">
                {h.openHours && <span><Icon name="clock" size={14} /> {h.openHours}</span>}
                {h.phone && <span><Icon name="phone" size={14} /> {h.phone}</span>}
              </div>
              <div className="tags">{h.specialties.map((t) => <span key={t} className="tag">{t}</span>)}</div>
            </div>
            <div className="hd-side">
              <a className="btn primary" href={mapsDirections(h)} target="_blank" rel="noreferrer"><Icon name="navigation" size={16} /> Get directions</a>
              {h.phone && <a className="btn" href={`tel:${h.phone}`}><Icon name="phone" size={16} /> Call</a>}
            </div>
          </div>
        </div>
      </section>

      <section className="section-in hd-docs">
        <div className="row between">
          <h2>Doctors at {h.name}</h2>
          <div className="row">
            <select value={spec} onChange={(e) => setSpec(e.target.value)} aria-label="Speciality">
              <option value="">All specialities</option>
              {[...new Set(h.specialties)].map((s) => <option key={s}>{s}</option>)}
            </select>
            <div className="seg">
              {[['', 'All'], ['ONLINE', 'Video'], ['OFFLINE', 'In-person']].map(([v, l]) => <button key={l} className={mode === v ? 'on' : ''} onClick={() => setMode(v)}>{l}</button>)}
            </div>
          </div>
        </div>
        <Alert>{err}</Alert>
        {!user && <Alert type="ok">You can browse freely — <Link to="/login">sign in</Link> or <Link to="/register">create an account</Link> when you're ready to book.</Alert>}
        {docs === null ? <Spinner /> : docs.length === 0 ? <p className="empty">No doctors match these filters.</p> : (
          <div className="doc-list">{docs.map((d) => <DoctorCard key={d.id} d={d} canBook={canBook || !user} loggedIn={!!user} />)}</div>
        )}
      </section>
    </main>
  );
}
