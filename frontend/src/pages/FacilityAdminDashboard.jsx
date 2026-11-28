import { useEffect, useState } from 'react';
import api from '../services/api';
import AppointmentsTable from '../components/AppointmentsTable';
import DoctorManager from '../components/DoctorManager';
import HospitalManager from '../components/HospitalManager';
import StaffOnboarding from '../components/StaffOnboarding';
import { Card, PageHead, Stat, Tabs } from '../components/ui';

export default function FacilityAdminDashboard() {
  const [appts, setAppts] = useState([]);
  const [doctors, setDoctors] = useState(0);
  const load = () => {
    api.get('/api/appointments').then((r) => setAppts(r.data)).catch(() => {});
    api.get('/api/doctors').then((r) => setDoctors(r.data.length)).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const today = new Date().toDateString();
  return (
    <>
      <PageHead title="Facility management" sub="Manage hospitals, doctors, schedules and daily operations." />
      <div className="stats">
        <Stat label="Active doctors" value={doctors} />
        <Stat label="Visits today" value={appts.filter((a) => new Date(a.appointmentTime).toDateString() === today && a.status !== 'CANCELLED').length} />
        <Stat label="Open bookings" value={appts.filter((a) => a.status === 'BOOKED').length} />
      </div>
      <Tabs tabs={[
        { label: 'Hospitals', content: <HospitalManager /> },
        { label: 'Doctors', content: <DoctorManager /> },
        { label: 'Staff logins', content: <StaffOnboarding /> },
        { label: 'Appointments', content: <Card title="Appointments"><AppointmentsTable appointments={appts} role="FACILITY_ADMIN" onChanged={load} /></Card> },
      ]} />
    </>
  );
}
