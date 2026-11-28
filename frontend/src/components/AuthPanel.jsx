import { Link } from 'react-router-dom';
import Icon from './icons';

export default function AuthPanel() {
  return (
    <aside className="auth-panel">
      <Link to="/" className="brand"><span className="brand-mark">+</span><span>MediCare</span></Link>
      <div>
        <h2>Better care, a few taps away.</h2>
        <ul>
          <li><Icon name="pin" size={18} /> Find top-rated hospitals near you, by disease</li>
          <li><Icon name="video" size={18} /> Consult on video or visit in person</li>
          <li><Icon name="file" size={18} /> Get your prescription in the app and by e-mail</li>
          <li><Icon name="shield" size={18} /> Private, role-based access to your records</li>
        </ul>
      </div>
      <p className="muted-light">© MediCare Health Alliances</p>
    </aside>
  );
}
