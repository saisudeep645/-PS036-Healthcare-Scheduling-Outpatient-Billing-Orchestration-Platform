# MediCare – first sign-in

| | |
|---|---|
| Web app | http://localhost:5173 |
| Role | **Super Admin** |
| Email | `superadmin@medicare.com` |
| Password | `McABicAD5Mu1#26` |

This is the only account in a fresh installation (no demo accounts). It is created automatically the first time
`auth-service` starts on an empty database.

**Change the password after your first sign-in** (top-right name > Account), or set your own before the first
start with the environment variables `MEDICARE_ADMIN_EMAIL`, `MEDICARE_ADMIN_PASSWORD`, `MEDICARE_ADMIN_NAME`.

## Add your people (all inside the app)
1. Sign in as Super Admin > **Control centre**.
2. **Hospitals** tab: add a hospital (use *Find on map* for the location).
3. **Doctors** tab: add a doctor, tick *Also create a login*, then click **Schedule** to add time slots
   (supports repeating weekdays).
4. **All users** tab: create Receptionist, Billing, Finance Manager, Facility Admin and System Admin accounts.
5. Patients register themselves at /register, or a receptionist registers them.

Accounts created by an administrator get a temporary password and must choose their own at first sign-in.
Forgot a password? An administrator uses **Reset password** in the users table.
After 5 wrong passwords an e-mail is locked for 15 minutes.

## Test accounts (optional)
Run `node testing/seed-test-data.mjs` to create one account for every role (admin, facility, receptionist, billing,
finance, 4 doctors, 3 patients) with the password `Test@1234`, plus sample hospitals, doctors and slots.
The full list is in `testing/TEST-DATA.md`. API explorer: http://localhost:8080/swagger-ui.html
