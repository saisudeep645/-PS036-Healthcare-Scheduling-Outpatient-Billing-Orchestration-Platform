import { useState } from 'react';
import Icon from './icons';

export const fmtMoney = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtDateTime = (s) =>
  s ? new Date(s).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
export const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—');
export const fmtTime = (t) => (t ? t.slice(0, 5) : '');
export const invoiceNo = (id) => `INV-${String(id).padStart(6, '0')}`;

export const StatusBadge = ({ status }) => (
  <span className={`badge badge-${String(status).toLowerCase()}`}>{status}</span>
);

export const Alert = ({ type = 'error', children }) =>
  children ? <div className={`alert alert-${type}`} role="alert">{children}</div> : null;

export const PageHead = ({ title, sub, actions }) => (
  <header className="page-head">
    <div>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
    {actions && <div className="row">{actions}</div>}
  </header>
);

export const Card = ({ title, actions, children }) => (
  <section className="card">
    {(title || actions) && (
      <header className="card-head">
        <h3>{title}</h3>
        <div className="row">{actions}</div>
      </header>
    )}
    {children}
  </section>
);

export const Stat = ({ label, value, icon, tone }) => (
  <div className={`stat ${tone ? `tone-${tone}` : ''}`}>
    {icon && <span className="stat-icon"><Icon name={icon} size={20} /></span>}
    <span className="stat-value">{value}</span>
    <span className="stat-label">{label}</span>
  </div>
);

export const Empty = ({ children }) => <p className="empty">{children}</p>;

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <header className="card-head">
          <h3>{title}</h3>
          <button className="btn ghost" onClick={onClose}>Close</button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function Tabs({ tabs }) {
  const [i, setI] = useState(0);
  return (
    <>
      <div className="tabs" role="tablist">
        {tabs.map((t, k) => (
          <button key={t.label} role="tab" aria-selected={k === i} className={k === i ? 'active' : ''} onClick={() => setI(k)}>
            {t.label}
          </button>
        ))}
      </div>
      {tabs[i].content}
    </>
  );
}

export const initials = (name = '') =>
  name.replace(/^(dr\.?|mr\.?|mrs\.?|ms\.?)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
export const firstName = (name = '') => name.replace(/^(dr\.?\s+)/i, '').split(/\s+/)[0] || '';

/** Colourful initials badge, colour is derived from the name so it stays stable. */
export const Avatar = ({ name, size = 44, square = false }) => {
  const hue = [...(name || '?')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      className={`avatar ${square ? 'square' : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${hue} 62% 46%), hsl(${(hue + 40) % 360} 62% 38%))` }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
};

/** 4.6 ★ (1,240) */
export const Rating = ({ value, count, size = 14 }) => {
  if (value === null || value === undefined) return <span className="muted">New</span>;
  return (
    <span className="rating" title={`${Number(value).toFixed(1)} out of 5`}>
      <Icon name="star" size={size} fill />
      <strong>{Number(value).toFixed(1)}</strong>
      {count ? <span className="muted">({Number(count).toLocaleString('en-IN')})</span> : null}
    </span>
  );
};

/** Online (video) vs offline (in-person) consultation. Rows saved before this feature have no mode = in-person. */
export const isOnline = (mode) => String(mode || '').toUpperCase() === 'ONLINE';
export const ModeBadge = ({ mode }) =>
  isOnline(mode) ? (
    <span className="mode mode-online"><Icon name="video" size={13} /> Video</span>
  ) : (
    <span className="mode mode-offline"><Icon name="building" size={13} /> In-person</span>
  );

export const Spinner = ({ label = 'Loading…' }) => (
  <div className="spinner-wrap" role="status"><span className="spinner" /><span>{label}</span></div>
);

export const supportsMode = (d, mode) => {
  const m = d?.consultationModes;
  if (!m) return true;
  return m.split(',').map((x) => x.trim().toUpperCase()).includes(mode);
};

export const feeFor = (d, mode) => (isOnline(mode) && d?.onlineFee != null ? d.onlineFee : d?.consultationFee);

export const fmtDistance = (km) => (km === null || km === undefined ? '' : km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);

/** "Today, 4:30 PM" / "Tomorrow, 9:00 AM" / "Fri 23 Oct, 9:00 AM" */
export const fmtSoon = (s) => {
  if (!s) return '';
  const d = new Date(s);
  const t = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(d) - startOf(new Date())) / 86400000);
  if (diff === 0) return `Today, ${t}`;
  if (diff === 1) return `Tomorrow, ${t}`;
  return `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, ${t}`;
};
