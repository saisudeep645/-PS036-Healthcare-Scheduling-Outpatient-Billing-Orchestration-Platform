import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME } from '../roles';
import Login from '../pages/Login';
import Register from '../pages/Register';
import PatientDashboard from '../pages/PatientDashboard';
import DoctorDashboard from '../pages/DoctorDashboard';
import ReceptionistDashboard from '../pages/ReceptionistDashboard';
import FacilityAdminDashboard from '../pages/FacilityAdminDashboard';
import BillingDashboard from '../pages/BillingDashboard';
import FinanceDashboard from '../pages/FinanceDashboard';
import AdminDashboard from '../pages/AdminDashboard';
import SuperAdminDashboard from '../pages/SuperAdminDashboard';
import MyAppointments from '../pages/MyAppointments';
import Invoices from '../pages/Invoices';
import InvoicePage from '../pages/InvoicePage';
import PublicLayout from '../components/PublicLayout';
import Home from '../pages/Home';
import HospitalSearch from '../pages/HospitalSearch';
import HospitalDetail from '../pages/HospitalDetail';
import BookAppointment from '../pages/BookAppointment';
import Prescriptions from '../pages/Prescriptions';
import PrescriptionView from '../pages/PrescriptionView';
import Account from '../pages/Account';

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={ROLE_HOME[user.role]} replace />;
}

const guard = (roles, el) => <ProtectedRoute roles={roles}>{el}</ProtectedRoute>;
const ALL = ['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'FACILITY_ADMIN', 'BILLING', 'FINANCE_MANAGER', 'ADMIN', 'SUPER_ADMIN'];
const RX_ROLES = ['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'FACILITY_ADMIN', 'ADMIN', 'SUPER_ADMIN'];
const BILL_VIEW = ['PATIENT', 'RECEPTIONIST', 'FACILITY_ADMIN', 'BILLING', 'FINANCE_MANAGER', 'ADMIN', 'SUPER_ADMIN'];

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/hospitals" element={<HospitalSearch />} />
        <Route path="/hospitals/:id" element={<HospitalDetail />} />
        <Route path="/book/:doctorId" element={guard(['PATIENT'], <BookAppointment />)} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/app" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<HomeRedirect />} />
        <Route path="patient" element={guard(['PATIENT'], <PatientDashboard />)} />
        <Route path="doctor" element={guard(['DOCTOR'], <DoctorDashboard />)} />
        <Route path="reception" element={guard(['RECEPTIONIST'], <ReceptionistDashboard />)} />
        <Route path="facility" element={guard(['FACILITY_ADMIN'], <FacilityAdminDashboard />)} />
        <Route path="billing" element={guard(['BILLING'], <BillingDashboard />)} />
        <Route path="finance" element={guard(['FINANCE_MANAGER'], <FinanceDashboard />)} />
        <Route path="admin" element={guard(['ADMIN'], <AdminDashboard />)} />
        <Route path="super-admin" element={guard(['SUPER_ADMIN'], <SuperAdminDashboard />)} />
        <Route path="account" element={guard(ALL, <Account />)} />
        <Route path="appointments" element={guard(ALL, <MyAppointments />)} />
        <Route path="prescriptions" element={guard(RX_ROLES, <Prescriptions />)} />
        <Route path="prescriptions/:appointmentId" element={guard(RX_ROLES, <PrescriptionView />)} />
        <Route path="invoices" element={guard(BILL_VIEW, <Invoices />)} />
        <Route path="invoices/:id" element={guard(BILL_VIEW, <InvoicePage />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
