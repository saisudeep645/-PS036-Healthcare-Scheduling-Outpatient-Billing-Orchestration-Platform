export const ROLE_LABEL = {
  PATIENT: 'Patient',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  FACILITY_ADMIN: 'Facility Admin',
  BILLING: 'Billing Staff',
  FINANCE_MANAGER: 'Finance Manager',
  ADMIN: 'System Admin',
  SUPER_ADMIN: 'Super Admin',
};

export const ROLE_HOME = {
  PATIENT: '/app/patient',
  DOCTOR: '/app/doctor',
  RECEPTIONIST: '/app/reception',
  FACILITY_ADMIN: '/app/facility',
  BILLING: '/app/billing',
  FINANCE_MANAGER: '/app/finance',
  ADMIN: '/app/admin',
  SUPER_ADMIN: '/app/super-admin',
};

// [label, path, icon]
const APPTS = ['Appointments', '/app/appointments', 'calendar'];
const RX = ['Prescriptions', '/app/prescriptions', 'file'];
const INVOICES = ['Invoices', '/app/invoices', 'card'];

export const NAV = {
  PATIENT: [['Dashboard', ROLE_HOME.PATIENT, 'grid'], ['Find hospitals', '/hospitals', 'search'], ['My appointments', '/app/appointments', 'calendar'], ['My prescriptions', '/app/prescriptions', 'file'], ['My invoices', '/app/invoices', 'card']],
  DOCTOR: [['My practice', ROLE_HOME.DOCTOR, 'stethoscope'], ['Consultations', '/app/appointments', 'calendar'], RX],
  RECEPTIONIST: [['Front desk', ROLE_HOME.RECEPTIONIST, 'users'], APPTS, RX, INVOICES],
  FACILITY_ADMIN: [['Facility', ROLE_HOME.FACILITY_ADMIN, 'building'], APPTS, RX, INVOICES],
  BILLING: [['Billing', ROLE_HOME.BILLING, 'card'], APPTS, INVOICES],
  FINANCE_MANAGER: [['Finance', ROLE_HOME.FINANCE_MANAGER, 'activity'], APPTS, INVOICES],
  ADMIN: [['Administration', ROLE_HOME.ADMIN, 'shield'], APPTS, RX, INVOICES],
  SUPER_ADMIN: [['Control centre', ROLE_HOME.SUPER_ADMIN, 'shield'], APPTS, RX, INVOICES],
};
export const ALL_ROLES = Object.keys(ROLE_LABEL);
