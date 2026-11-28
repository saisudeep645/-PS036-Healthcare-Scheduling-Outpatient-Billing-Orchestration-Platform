import { Link } from 'react-router-dom';
import Icon from './icons';
import { Avatar, Rating, feeFor, fmtDistance, fmtMoney, fmtSoon, supportsMode } from './ui';
import { mapsDirections } from '../services/location';

/** One hospital in search results. `highlight` = specialities the patient searched for. */
export function HospitalCard({ h, highlight = [] }) {
  const hl = highlight.map((x) => x.toLowerCase());
  const tags = [...h.specialties].sort((a, b) => hl.includes(b.toLowerCase()) - hl.includes(a.toLowerCase()));
  return (
    <article className="hosp-card">
      <div className="hosp-top">
        <Avatar name={h.name} size={56} square />
        <div className="hosp-title">
          <h3><Link to={`/hospitals/${h.id}`}>{h.name}</Link></h3>
          <p className="muted"><Icon name="pin" size={13} /> {[h.area, h.city].filter(Boolean).join(', ')}</p>
        </div>
        {h.distanceKm !== null && h.distanceKm !== undefined && (
          <span className="dist"><Icon name="navigation" size={13} /> {fmtDistance(h.distanceKm)}</span>
        )}
      </div>
      <div className="hosp-meta">
        <Rating value={h.rating} count={h.reviewCount} />
        <span className="muted">{h.type}</span>
        {h.emergency24x7 && <span className="pill pill-red"><Icon name="zap" size={12} /> 24x7 Emergency</span>}
        {h.onlineAvailable && <span className="pill pill-blue"><Icon name="video" size={12} /> Video consult</span>}
      </div>
      <div className="tags">
        {tags.slice(0, 5).map((t) => (
          <span key={t} className={`tag ${hl.includes(t.toLowerCase()) ? 'tag-hit' : ''}`}>{t}</span>
        ))}
        {tags.length > 5 && <span className="tag tag-more">+{tags.length - 5}</span>}
      </div>
      <div className="hosp-foot">
        <div>
          <span className="muted">{h.doctorCount} doctors</span>
          {h.minFee !== null && h.minFee !== undefined && <strong> · from {fmtMoney(h.minFee).replace('.00', '')}</strong>}
        </div>
        <div className="row">
          <a className="btn small" href={mapsDirections(h)} target="_blank" rel="noreferrer">Directions</a>
          <Link className="btn small primary" to={`/hospitals/${h.id}`}>View doctors</Link>
        </div>
      </div>
    </article>
  );
}

export function MapHospitalCard({ h }) {
  return (
    <article className="hosp-card map-hosp-card">
      <div className="hosp-top">
        <Avatar name={h.name} size={56} square />
        <div className="hosp-title">
          <h3>{h.name}</h3>
          <p className="muted"><Icon name="pin" size={13} /> {h.area || 'Address unavailable'}</p>
        </div>
        <span className="dist"><Icon name="navigation" size={13} /> {fmtDistance(h.distanceKm)}</span>
      </div>
      <div className="hosp-meta">
        <span className="badge">Map listing</span>
        <span className="muted">From OpenStreetMap</span>
      </div>
      <p className="muted map-hosp-note">This hospital is near your selected location. Booking is available for hospitals registered with MediCare.</p>
      <div className="hosp-foot">
        <div className="row">
          {h.phone && <a className="btn small" href={`tel:${h.phone}`}><Icon name="phone" size={13} /> Call</a>}
          {h.website && <a className="btn small" href={h.website} target="_blank" rel="noreferrer">Website</a>}
        </div>
        <a className="btn small primary" href={mapsDirections(h)} target="_blank" rel="noreferrer"><Icon name="navigation" size={13} /> Directions</a>
      </div>
    </article>
  );
}

/** A doctor on a hospital page, with the two ways to consult. `canBook` is false for non-patients. */
export function DoctorCard({ d, canBook = true, loggedIn = false }) {
  const online = supportsMode(d, 'ONLINE');
  const offline = supportsMode(d, 'OFFLINE');
  const gate = !loggedIn ? 'Sign in to book' : 'Patients only';
  return (
    <article className="doc-card">
      <Avatar name={d.name} size={64} />
      <div className="doc-body">
        <h3>{d.name}</h3>
        <p className="doc-spec">{d.specialization}{d.qualification ? ` · ${d.qualification}` : ''}</p>
        <div className="hosp-meta">
          <Rating value={d.rating} count={d.reviewCount} />
          {d.experienceYears ? <span className="muted">{d.experienceYears} yrs experience</span> : null}
          {d.languages && <span className="muted">{d.languages}</span>}
        </div>
        {d.about && <p className="muted doc-about">{d.about}</p>}
        <p className="next">
          <Icon name="clock" size={14} />{' '}
          {d.nextAvailable ? <>Next available: <strong>{fmtSoon(d.nextAvailable)}</strong></> : <span className="muted">No open slots right now</span>}
        </p>
      </div>
      <div className="doc-book">
        {online && (
          canBook ? (
            <Link className="btn primary" to={`/book/${d.id}?mode=ONLINE`}>
              <Icon name="video" size={16} /> Video · {fmtMoney(feeFor(d, 'ONLINE')).replace('.00', '')}
            </Link>
          ) : <span className="btn disabled-look">{gate}</span>
        )}
        {offline && (
          canBook ? (
            <Link className="btn" to={`/book/${d.id}?mode=OFFLINE`}>
              <Icon name="building" size={16} /> Visit · {fmtMoney(feeFor(d, 'OFFLINE')).replace('.00', '')}
            </Link>
          ) : !online && <span className="btn disabled-look">{gate}</span>
        )}
      </div>
    </article>
  );
}
