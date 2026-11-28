import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Icon from './icons';
import { fmtSoon } from './ui';

const ICON = { BOOKING: 'calendar', CANCELLED: 'x', RESCHEDULED: 'clock', PRESCRIPTION: 'file', COMPLETED: 'check' };

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(() => {
    api.get('/api/appointments/notifications').then((r) => setItems(r.data)).catch(() => {});
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const unread = items.filter((n) => !n.seen).length;
  const go = async (n) => {
    setOpen(false);
    if (!n.seen) {
      await api.patch(`/api/appointments/notifications/${n.id}/read`).catch(() => {});
      load();
    }
    if (n.type === 'PRESCRIPTION' && n.appointmentId) navigate(`/app/prescriptions/${n.appointmentId}`);
    else navigate('/app/appointments');
  };
  const readAll = async () => {
    await api.patch('/api/appointments/notifications/read-all').catch(() => {});
    load();
  };

  return (
    <div className="bell-wrap" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
        <Icon name="bell" size={20} />
        {unread > 0 && <span className="bell-dot">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="bell-menu" role="menu">
          <div className="bell-head">
            <strong>Notifications</strong>
            {unread > 0 && <button className="link-btn" onClick={readAll}>Mark all read</button>}
          </div>
          {items.length === 0 && <p className="empty">You're all caught up.</p>}
          {items.map((n) => (
            <button key={n.id} className={`bell-item ${n.seen ? '' : 'unseen'}`} onClick={() => go(n)}>
              <span className="bell-ico"><Icon name={ICON[n.type] || 'bell'} size={16} /></span>
              <span>
                <strong>{n.title}</strong>
                <span className="muted block">{n.message}</span>
                <span className="muted block small-t">{fmtSoon(n.createdAt)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
