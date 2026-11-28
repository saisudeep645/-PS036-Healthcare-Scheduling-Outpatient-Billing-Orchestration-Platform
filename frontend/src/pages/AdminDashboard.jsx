import UserManager from '../components/UserManager';
import DoctorManager from '../components/DoctorManager';
import HospitalManager from '../components/HospitalManager';
import { PageHead, Tabs } from '../components/ui';

export default function AdminDashboard() {
  return (
    <>
      <PageHead title="System administration" sub="Manage user accounts, roles and doctors. Administrator accounts are managed by a Super Admin." />
      <Tabs tabs={[
        { label: 'Users & roles', content: <UserManager /> },
        { label: 'Hospitals', content: <HospitalManager /> },
        { label: 'Doctors', content: <DoctorManager /> },
        { label: 'Services', content: (
          <section className="card">
            <h3>Platform services</h3>
            <p><a href="http://localhost:8761" target="_blank" rel="noreferrer">Eureka dashboard</a> — shows every registered microservice instance.</p>
            <p><a href="http://localhost:8080/actuator/health" target="_blank" rel="noreferrer">API Gateway health</a></p>
          </section>) },
      ]} />
    </>
  );
}
