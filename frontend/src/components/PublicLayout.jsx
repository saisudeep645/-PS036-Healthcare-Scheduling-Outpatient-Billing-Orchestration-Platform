import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME } from '../roles';
import Icon from './icons';

export default function PublicLayout() {
  const { user } = useAuth();
  return (
    <div className="public">
      <header className="pub-nav">
        <div className="pub-nav-in">
          <Link to="/" className="brand dark"><span className="brand-mark">+</span><span>MediCare</span></Link>
          <nav className="pub-links">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/hospitals">Find hospitals</NavLink>
            <NavLink to="/hospitals?online=true">Video consult</NavLink>
          </nav>
          <div className="row">
            {user ? (
              <Link className="btn primary small" to={ROLE_HOME[user.role]}>My dashboard</Link>
            ) : (
              <>
                <Link className="btn small" to="/login">Sign in</Link>
                <Link className="btn primary small" to="/register">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="pub-foot">
        <div className="pub-foot-in">
          <div>
            <div className="brand"><span className="brand-mark">+</span><span>MediCare</span></div>
            <p className="muted">Find the right hospital, consult online or in person, and receive your prescription digitally.</p>
          </div>
          <p className="muted"><Icon name="shield" size={14} /> Your health records are protected with role-based access. In an emergency call your local emergency number or visit the nearest 24x7 hospital.</p>
        </div>
      </footer>
    </div>
  );
}
