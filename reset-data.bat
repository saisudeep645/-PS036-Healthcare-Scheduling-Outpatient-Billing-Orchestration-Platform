@echo off
REM Deletes ALL MediCare data and recreates empty databases. Stop all services first.
REM Needs psql on PATH (installed with PostgreSQL). You will be asked for the postgres password.
echo This will DELETE ALL DATA in medicare_auth, medicare_doctor, medicare_appointment and medicare_billing.
set /p OK=Type YES to continue: 
if /I not "%OK%"=="YES" exit /b 1
psql -U postgres -h localhost -f database\reset-databases.sql
echo Done. Start the services again; the Super Admin account is recreated automatically.
pause
