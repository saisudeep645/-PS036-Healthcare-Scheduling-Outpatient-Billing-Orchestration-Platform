import { useEffect, useState } from 'react';
import axios from 'axios';
import UserManager from '../components/UserManager';
import DoctorManager from '../components/DoctorManager';
import HospitalManager from '../components/HospitalManager';
import { Card, PageHead, Tabs } from '../components/ui';

const MATRIX = [
  ['Patient', 'Doctors, own appointments, own invoices'],
  ['Doctor', 'Own profile, availability, assigned consultations'],
  ['Receptionist', 'Register patients, book and manage appointments'],
  ['Facility Admin', 'Doctors, schedules, facility operations'],
  ['Billing Staff', 'Create invoices, adjust charges, record payments'],
  ['Finance Manager', 'Revenue reports, billing adjustments'],
  ['System Admin', 'Users, roles (not administrators), doctors'],
  ['Super Admin', 'Everything, including administrator accounts'],
];

function Security() {
  const [health, setHealth] = useState('checking…');
  useEffect(() => {
    axios.get((import.meta.env.VITE_API_URL || 'http://localhost:8080') + '/actuator/health')
      .then((r) => setHealth(r.data.status)).catch(() => setHealth('DOWN'));
  }, []);
  return (
    <>
      <Card title="Access policy">
        <div className="table-wrap"><table>
          <thead><tr><th>Role</th><th>Permitted</th></tr></thead>
          <tbody>{MATRIX.map(([r, p]) => <tr key={r}><td>{r}</td><td>{p}</td></tr>)}</tbody>
        </table></div>
      </Card>
      <Card title="Security posture">
        <p>API Gateway status: <strong>{health}</strong></p>
        <ul>
          <li>JWT (HS256) is validated at the gateway and again inside every service.</li>
          <li>Public sign-up only creates patients; privileged roles require an administrator.</li>
          <li>Set <code>JWT_SECRET</code> and <code>DB_PASSWORD</code> as environment variables before deploying.</li>
        </ul>
      </Card>
    </>
  );
}

export default function SuperAdminDashboard() {
  return (
    <>
      <PageHead title="Control centre" sub="Administrators, security policy and platform oversight." />
      <Tabs tabs={[
        { label: 'Administrators', content: <UserManager onlyAdmins /> },
        { label: 'All users', content: <UserManager /> },
        { label: 'Hospitals', content: <HospitalManager /> },
        { label: 'Doctors', content: <DoctorManager /> },
        { label: 'Security', content: <Security /> },
      ]} />
    </>
  );
}
