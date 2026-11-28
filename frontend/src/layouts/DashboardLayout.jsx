import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import Icon from '../components/icons';
import NotificationBell from '../components/NotificationBell';
import { Avatar } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { NAV, ROLE_LABEL } from '../roles';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const out = () => {
    logout();
    navigate('/login');
  };
  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link to="/" className="brand">
          <span className="brand-mark">+</span>
          <span>MediCare</span>
        </Link>
        <nav onClick={() => setOpen(false)}>
          {NAV[user.role].map(([label, to, icon]) => (
            <NavLink key={to + label} to={to} end className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={icon || 'grid'} size={18} /> {label}
            </NavLink>
          ))}
          <NavLink to="/app/account" end className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="lock" size={18} /> Account
          </NavLink>
        </nav>
        <div className="who">
          <button className="btn ghost light" onClick={out}><Icon name="logout" size={16} /> Log out</button>
        </div>
      </aside>
      <div className="main-col">
        <header className="topbar no-print">
          <button className="icon-btn menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Menu"><Icon name={open ? 'x' : 'menu'} size={22} /></button>
          <span className="topbar-space" />
          <NotificationBell />
          <Link to="/app/account" className="user-chip" title="My account">
            <Avatar name={user.name} size={34} />
            <span><strong>{user.name}</strong><span className="muted block">{ROLE_LABEL[user.role]}</span></span>
          </Link>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
