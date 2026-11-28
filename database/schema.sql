-- OPTIONAL reference (older snapshot; hospitals, prescriptions and notifications tables are created by Hibernate). Hibernate (ddl-auto: update) creates these tables automatically on first start.

-- \c medicare_auth
CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL,   -- PATIENT, DOCTOR, RECEPTIONIST, FACILITY_ADMIN, BILLING, FINANCE_MANAGER, ADMIN, SUPER_ADMIN
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- \c medicare_doctor
CREATE TABLE doctors (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  specialization VARCHAR(255) NOT NULL,
  qualification VARCHAR(255),
  facility VARCHAR(255),
  phone VARCHAR(50),
  consultation_fee NUMERIC(10,2) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE availability (
  id BIGSERIAL PRIMARY KEY,
  doctor_id BIGINT NOT NULL,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  booked BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (doctor_id, date, start_time)
);

-- \c medicare_appointment
CREATE TABLE appointments (
  id BIGSERIAL PRIMARY KEY,
  patient_id BIGINT NOT NULL, patient_name VARCHAR(255), patient_email VARCHAR(255),
  doctor_id BIGINT NOT NULL, doctor_name VARCHAR(255), doctor_email VARCHAR(255),
  specialization VARCHAR(255), facility VARCHAR(255),
  slot_id BIGINT NOT NULL,
  appointment_time TIMESTAMP NOT NULL,
  fee NUMERIC(10,2),
  status VARCHAR(20) NOT NULL,  -- BOOKED, COMPLETED, CANCELLED
  notes VARCHAR(500), booked_by VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

-- \c medicare_billing
CREATE TABLE bills (
  id BIGSERIAL PRIMARY KEY,
  appointment_id BIGINT NOT NULL UNIQUE,
  patient_id BIGINT, patient_name VARCHAR(255), patient_email VARCHAR(255), doctor_name VARCHAR(255),
  consultation_fee NUMERIC(12,2), additional_charges NUMERIC(12,2), discount NUMERIC(12,2),
  tax NUMERIC(12,2), amount NUMERIC(12,2),
  payment_status VARCHAR(20) NOT NULL,  -- PENDING, PAID, CANCELLED
  payment_method VARCHAR(50), paid_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);


-- ===== Added for hospital discovery, online/offline consultations and prescriptions (created automatically by Hibernate) =====
-- \c medicare_doctor
CREATE TABLE hospitals (
  id BIGSERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL, type VARCHAR(255), address VARCHAR(500), area VARCHAR(255),
  city VARCHAR(255), state VARCHAR(255), pincode VARCHAR(255), latitude DOUBLE PRECISION NOT NULL, longitude DOUBLE PRECISION NOT NULL,
  phone VARCHAR(255), rating DOUBLE PRECISION NOT NULL, review_count INT NOT NULL, emergency24x7 BOOLEAN NOT NULL,
  open_hours VARCHAR(255), specialties VARCHAR(1000), about VARCHAR(500), active BOOLEAN NOT NULL DEFAULT TRUE
);
ALTER TABLE doctors ADD COLUMN hospital_id BIGINT, ADD COLUMN online_fee NUMERIC(10,2), ADD COLUMN consultation_modes VARCHAR(255),
  ADD COLUMN experience_years INT, ADD COLUMN rating DOUBLE PRECISION, ADD COLUMN review_count INT, ADD COLUMN languages VARCHAR(255), ADD COLUMN about VARCHAR(500);

-- \c medicare_appointment
ALTER TABLE appointments ADD COLUMN hospital_id BIGINT, ADD COLUMN consultation_mode VARCHAR(255) DEFAULT 'OFFLINE',
  ADD COLUMN meeting_link VARCHAR(300), ADD COLUMN concern VARCHAR(300);
CREATE TABLE prescriptions (
  id BIGSERIAL PRIMARY KEY, appointment_id BIGINT NOT NULL UNIQUE, receipt_no VARCHAR(255), patient_id BIGINT, patient_name VARCHAR(255),
  patient_email VARCHAR(255), doctor_id BIGINT, doctor_name VARCHAR(255), doctor_email VARCHAR(255), specialization VARCHAR(255),
  facility VARCHAR(255), hospital_id BIGINT, consultation_mode VARCHAR(255), consultation_time TIMESTAMP, diagnosis VARCHAR(1000),
  tests VARCHAR(500), advice VARCHAR(1000), follow_up_date DATE, issued_at TIMESTAMP, emailed_at TIMESTAMP
);
CREATE TABLE prescription_medicines (
  prescription_id BIGINT NOT NULL REFERENCES prescriptions(id), name VARCHAR(150), dosage VARCHAR(80),
  frequency VARCHAR(80), duration VARCHAR(80), instructions VARCHAR(300)
);
CREATE TABLE notifications (
  id BIGSERIAL PRIMARY KEY, user_email VARCHAR(255) NOT NULL, type VARCHAR(255), title VARCHAR(255),
  message VARCHAR(1000), appointment_id BIGINT, seen BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMP
);
