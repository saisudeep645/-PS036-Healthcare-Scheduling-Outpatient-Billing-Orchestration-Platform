-- RESET: deletes ALL data and recreates the four empty databases.
-- Run as the postgres superuser while the services are STOPPED:
--   psql -U postgres -f database/reset-databases.sql
-- On the next start the auth-service creates the first Super Admin again.

DROP DATABASE IF EXISTS medicare_auth WITH (FORCE);
DROP DATABASE IF EXISTS medicare_doctor WITH (FORCE);
DROP DATABASE IF EXISTS medicare_appointment WITH (FORCE);
DROP DATABASE IF EXISTS medicare_billing WITH (FORCE);

CREATE DATABASE medicare_auth;
CREATE DATABASE medicare_doctor;
CREATE DATABASE medicare_appointment;
CREATE DATABASE medicare_billing;
