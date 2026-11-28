# MediCare - Swagger UI + Test Data Guide

Everything you need to test every feature: where Swagger is, every login, every request body, and a step-by-step test flow with the expected result.

## 1. Open Swagger UI

Start the backend as usual (`run-backend.bat` / `./run-backend.sh`), then open:

| What | URL |
|---|---|
| **Swagger UI - all services in one page (use this)** | http://localhost:8080/swagger-ui.html |
| Single service Swagger (direct, optional) | auth http://localhost:8081/swagger-ui.html · doctor :8082 · appointment :8083 · billing :8084 |
| Raw OpenAPI JSON (import into Postman / Insomnia) | http://localhost:8080/docs/auth/v3/api-docs · `/docs/doctor/...` · `/docs/appointment/...` · `/docs/billing/...` |

The **dropdown at the top right** of the Swagger page ("Select a definition") switches between the 4 services: Auth & Users, Hospitals & Doctors, Appointments & Prescriptions, Billing.

Every endpoint shows **"Allowed roles"** (read from the real `@PreAuthorize` rules) and its request body is **pre-filled with example data**.

### How to log in inside Swagger (30 seconds)

1. Pick **1. Auth & Users** > `POST /api/auth/login` > **Try it out** > **Execute** (the body is pre-filled with the Super Admin).
2. Copy the value of `token` from the response.
3. Click the green **Authorize** button (top right) > paste the token (**without** the word `Bearer`) > **Authorize** > **Close**.
4. All calls now run as that user. To test another role, log in as that user, and click **Authorize > Logout > paste the new token**.
5. The token stays after a page refresh. Tokens expire - on a `401` just log in again.

## 2. All test accounts

Password for every test account: **`Test@1234`** (8+ chars, letter + number - the platform rule).

| Role | Name | Email | Password | Use it to test |
|---|---|---|---|---|
| SUPER_ADMIN | MediCare Super Admin | `superadmin@medicare.com` | `McABicAD5Mu1#26` | everything (from CREDENTIALS.md) |
| ADMIN | Arjun Admin | `admin@medicare.test` | `Test@1234` | users, roles, enable/disable, reset password (not other admins) |
| FACILITY_ADMIN | Anita Facility | `facility@medicare.test` | `Test@1234` | hospitals, doctors, slots, create DOCTOR/RECEPTIONIST logins only |
| RECEPTIONIST | Ramesh Reception | `reception@medicare.test` | `Test@1234` | register patients, book/reschedule/cancel for a patient |
| BILLING | Bhavana Billing | `billing@medicare.test` | `Test@1234` | create / adjust invoices, record payments |
| FINANCE_MANAGER | Farhan Finance | `finance@medicare.test` | `Test@1234` | revenue report, adjust invoices, record payments |
| DOCTOR | Dr. Anil Sharma | `doctor1@medicare.test` | `Test@1234` | Cardiology - own profile, slots, complete visit + prescription |
| DOCTOR | Dr. Priya Reddy | `doctor2@medicare.test` | `Test@1234` | Dermatology - own profile, slots, complete visit + prescription |
| DOCTOR | Dr. Ravi Kumar | `doctor3@medicare.test` | `Test@1234` | Orthopedics - own profile, slots, complete visit + prescription |
| DOCTOR | Dr. Sneha Rao | `doctor4@medicare.test` | `Test@1234` | Pediatrics - own profile, slots, complete visit + prescription |
| PATIENT | Rahul Verma | `patient1@medicare.test` | `Test@1234` | self-registered patient: book, cancel, reschedule, prescriptions, pay |
| PATIENT | Sita Devi | `patient2@medicare.test` | `Test@1234` | self-registered patient: book, cancel, reschedule, prescriptions, pay |
| PATIENT | Kiran Patient | `patient3@medicare.test` | `Test@1234` | registered by the receptionist |

> Accounts created by an administrator carry the flag `mustChangePassword = true`. The web app forces a password change on first sign-in; the API (and Swagger) still works, so you can ignore it while testing.

## 3. Load all the data in one command (recommended)

```bash
# backend must be running (gateway on 8080)
node testing/seed-test-data.mjs          # users + hospitals + doctors + slots
node testing/seed-test-data.mjs --flow   # same + a full booking > prescription > invoice > payment test
```

Node 18+ only (already required by the project) - no `npm install`. Safe to run again: existing items are skipped. Use `BASE_URL=http://host:8080` for another server. Slots are created for the next 14 days (Mon-Fri, 09:00-12:00, 30 min) so they never expire.

Do **not** also set `SEED_SAMPLE_DATA=true` if you want clean numbering - the built-in sample data adds its own hospitals and doctors. If you do, test data still works (different emails).

On a **fresh database** the ids come out like this (the Swagger examples assume them):

| Item | Ids |
|---|---|
| Users | 1 = Super Admin, 2-6 = staff, 7-10 = doctor logins, 11 = Rahul Verma, 12 = Sita Devi, 13 = Kiran Patient |
| Hospitals | 1 = Heart Centre, 2 = City Clinic, 3 = Sunrise |
| Doctors | 1 = Dr. Anil Sharma, 2 = Dr. Priya Reddy, 3 = Dr. Ravi Kumar, 4 = Dr. Sneha Rao |
| Slots | numbered from 1 in doctor order - read the real ids from `GET /api/doctors/{id}/availability` |

## 4. Hospitals, doctors and slots

| # | Hospital | City | Emergency | Rating | Specialties |
|---|---|---|---|---|---|
| 1 | MediCare Heart Centre | Vijayawada (16.4985, 80.6525) | 24x7 | 4.8 | Cardiology, Orthopedics, General Medicine |
| 2 | MediCare City Clinic | Vijayawada (16.505, 80.644) | no | 4.4 | Dermatology, Pediatrics |
| 3 | Sunrise Multispeciality Hospital | Vijayawada (16.534, 80.66) | 24x7 | 4.6 | General Medicine, Gastroenterology, Neurology |

| # | Doctor | Login email | Speciality | Hospital | In-person fee | Video fee | Modes |
|---|---|---|---|---|---|---|---|
| 1 | Dr. Anil Sharma | `doctor1@medicare.test` | Cardiology | MediCare Heart Centre | 800 | 600 | ONLINE,OFFLINE |
| 2 | Dr. Priya Reddy | `doctor2@medicare.test` | Dermatology | MediCare City Clinic | 600 | 450 | ONLINE,OFFLINE |
| 3 | Dr. Ravi Kumar | `doctor3@medicare.test` | Orthopedics | MediCare Heart Centre | 700 | 500 | ONLINE,OFFLINE |
| 4 | Dr. Sneha Rao | `doctor4@medicare.test` | Pediatrics | MediCare City Clinic | 500 | 400 | OFFLINE |

**Slots:** Monday-Friday, 09:00-12:00, 30 minutes (6 per day per doctor). Dr. Sneha Rao is **OFFLINE only** - handy for the "video not offered" negative test.

## 5. Copy-paste request bodies (manual route, in this order)

Log in as Super Admin first. Hospital and doctor profiles must exist before slots; the doctor profile email **must equal** the doctor login email.

### 5.1 Create staff / doctor logins - `POST /api/users`

Run once per user (Super Admin token). Change `name`, `email`, `role`:

```json
{
  "name": "Anita Facility",
  "email": "facility@medicare.test",
  "role": "FACILITY_ADMIN",
  "password": "Test@1234"
}
```
Other bodies: `admin@medicare.test` / ADMIN · `facility@medicare.test` / FACILITY_ADMIN · `reception@medicare.test` / RECEPTIONIST · `billing@medicare.test` / BILLING · `finance@medicare.test` / FINANCE_MANAGER · `doctor1@medicare.test` / DOCTOR · `doctor2@medicare.test` / DOCTOR · `doctor3@medicare.test` / DOCTOR · `doctor4@medicare.test` / DOCTOR

### 5.2 Patient self-registration - `POST /api/auth/register` (public, no token)

```json
{
  "name": "Rahul Verma",
  "email": "patient1@medicare.test",
  "password": "Test@1234"
}
```

### 5.3 Receptionist registers a patient - `POST /api/users/patients` (receptionist token)

```json
{
  "name": "Kiran Patient",
  "email": "patient3@medicare.test",
  "password": "Test@1234"
}
```

### 5.4 Create a hospital - `POST /api/hospitals` (Super Admin / Facility Admin / Admin)

```json
{
  "name": "MediCare Heart Centre",
  "type": "Super-speciality Hospital",
  "address": "Plot 12, Benz Circle, MG Road",
  "area": "Benz Circle",
  "city": "Vijayawada",
  "state": "Andhra Pradesh",
  "pincode": "520010",
  "latitude": 16.4985,
  "longitude": 80.6525,
  "phone": "0866-2400100",
  "rating": 4.8,
  "emergency24x7": true,
  "openHours": "Open 24 hours",
  "specialties": "Cardiology,Orthopedics,General Medicine",
  "about": "24x7 cath lab, ICU and emergency cardiac response."
}
```
Hospitals 2 and 3:

<details><summary>Show hospital 2 and 3 bodies</summary>

```json
{
  "name": "MediCare City Clinic",
  "type": "Clinic",
  "address": "4-21, Labbipet Main Road",
  "area": "Labbipet",
  "city": "Vijayawada",
  "state": "Andhra Pradesh",
  "pincode": "520010",
  "latitude": 16.505,
  "longitude": 80.644,
  "phone": "0866-2400200",
  "rating": 4.4,
  "emergency24x7": false,
  "openHours": "Mon-Sat 8:00 AM - 8:00 PM",
  "specialties": "Dermatology,Pediatrics",
  "about": "Neighbourhood clinic for skin and child health."
}
```
```json
{
  "name": "Sunrise Multispeciality Hospital",
  "type": "Multi-speciality Hospital",
  "address": "NH-16 Service Road, Gunadala",
  "area": "Gunadala",
  "city": "Vijayawada",
  "state": "Andhra Pradesh",
  "pincode": "520004",
  "latitude": 16.534,
  "longitude": 80.66,
  "phone": "0866-2400300",
  "rating": 4.6,
  "emergency24x7": true,
  "openHours": "Open 24 hours",
  "specialties": "General Medicine,Gastroenterology,Neurology",
  "about": "200-bed hospital with 24x7 emergency and diagnostics lab."
}
```
</details>

### 5.5 Create a doctor profile - `POST /api/doctors`

```json
{
  "name": "Dr. Anil Sharma",
  "email": "doctor1@medicare.test",
  "specialization": "Cardiology",
  "qualification": "MD, DM Cardiology",
  "phone": "9876500001",
  "consultationFee": 800,
  "onlineFee": 600,
  "consultationModes": "ONLINE,OFFLINE",
  "experienceYears": 18,
  "languages": "English, Hindi, Telugu",
  "about": "Interventional cardiologist.",
  "facility": "MediCare Heart Centre",
  "hospitalId": 1
}
```
Other doctors: use the table in section 4 (set `hospitalId` = 1 for Heart Centre, 2 for City Clinic).

### 5.6 Add slots - `POST /api/doctors/1/availability`

Date must be today or later. Repeating Mon-Fri for one week (adjust the dates to the coming Monday-Friday):

```json
{
  "date": "2026-11-30",
  "startTime": "09:00:00",
  "endTime": "12:00:00",
  "slotMinutes": 30,
  "untilDate": "2026-12-04",
  "weekdays": [
    1,
    2,
    3,
    4,
    5
  ]
}
```
Single day: leave out `untilDate` and `weekdays`.

### 5.7 Book - `POST /api/appointments` (patient token)

Get a free `slotId` from `GET /api/doctors/1/availability` (look for `"booked": false`).

```json
{
  "slotId": 1,
  "consultationMode": "OFFLINE",
  "concern": "Chest pain on exertion",
  "notes": "First visit"
}
```
Video visit: `"consultationMode": "ONLINE"` (response includes a `meetingLink`, fee = video fee).

Receptionist / admin booking **for** a patient - add the patient:

```json
{
  "slotId": 2,
  "patientId": 11,
  "patientName": "Rahul Verma",
  "patientEmail": "patient1@medicare.test",
  "consultationMode": "OFFLINE",
  "concern": "Follow-up visit"
}
```

### 5.8 Reschedule - `PATCH /api/appointments/{id}/reschedule`

```json
{ "newSlotId": 3 }
```

### 5.9 Complete + prescription - `PATCH /api/appointments/{id}/complete` (doctor token)

```json
{
  "diagnosis": "Mild hypertension",
  "medicines": [
    {
      "name": "Amlodipine",
      "dosage": "5 mg",
      "frequency": "Once daily, morning",
      "duration": "30 days",
      "instructions": "After food"
    },
    {
      "name": "Aspirin",
      "dosage": "75 mg",
      "frequency": "Once daily, night",
      "duration": "30 days",
      "instructions": "After dinner"
    }
  ],
  "tests": "ECG, Lipid profile",
  "advice": "Reduce salt, walk 30 minutes daily",
  "followUpDate": "2026-12-28"
}
```
(`followUpDate` must be a real date - update it if it is in the past.) The same body works for `PUT /api/appointments/{id}/prescription` to edit later.

### 5.10 Pay - `PATCH /api/billing/bills/{id}/payment`

```json
{
  "paymentStatus": "PAID",
  "paymentMethod": "UPI"
}
```
`paymentStatus`: `PENDING`, `PAID`, `CANCELLED`. A patient may only set `PAID` on their own invoice.

### 5.11 Adjust invoice - `PATCH /api/billing/bills/{id}/adjust` (Billing / Finance / Admin)

```json
{ "additionalCharges": 200, "discount": 100 }
```

### 5.12 Manual invoice - `POST /api/billing/bills` (Billing / Admin)

```json
{ "appointmentId": 1, "patientId": 11, "patientName": "Rahul Verma", "patientEmail": "patient1@medicare.test", "doctorName": "Dr. Anil Sharma", "consultationFee": 800, "additionalCharges": 150, "discount": 50 }
```

### 5.13 Other small bodies

| Endpoint | Body |
|---|---|
| `PATCH /api/users/{id}/role` | `{ "role": "BILLING" }` |
| `PATCH /api/users/{id}/enabled` | `{ "enabled": false }` |
| `PATCH /api/users/{id}/password` | `{ "password": "Temp@5678" }` |
| `POST /api/auth/change-password` | `{ "currentPassword": "Test@1234", "newPassword": "NewPass@5678" }` |
| Public searches (no login) | `GET /api/hospitals?disease=heart` · `?lat=16.50&lng=80.65&sort=nearest` · `?emergency=true` · `?online=true` · `GET /api/hospitals/diseases` · `GET /api/hospitals/1/doctors` |
| Doctor search | `GET /api/doctors?specialization=Cardiology` · `?disease=fever` · `?mode=ONLINE` · `?minRating=4.5` |

## 6. End-to-end test flow (about 5 minutes)

Or run `node testing/seed-test-data.mjs --flow` to do steps 3-8 automatically.

| Step | Log in as | Call | Expected |
|---|---|---|---|
| 1 | nobody | `GET /api/hospitals` | 200 - 3 hospitals, no token needed |
| 2 | nobody | `GET /api/hospitals?disease=heart` | 200 - only MediCare Heart Centre |
| 3 | patient1 | `GET /api/doctors/1/availability` | 200 - list of slots, pick one with `booked:false` |
| 4 | patient1 | `POST /api/appointments` (5.7) | **201**, status `BOOKED`, fee 800 |
| 5 | patient1 | `POST /api/appointments` same slot again | **409** "Slot already booked" |
| 6 | patient1 | `GET /api/appointments/notifications` | 200 - booking notification |
| 7 | doctor1 | `GET /api/appointments` | 200 - sees only his own appointment |
| 8 | doctor1 | `PATCH /api/appointments/{id}/complete` (5.9) | **200**, status `COMPLETED`, prescription saved, invoice auto-created |
| 9 | patient1 | `GET /api/appointments/{id}/prescription` | 200 - diagnosis + 2 medicines |
| 10 | patient1 | `GET /api/billing/bills` | 200 - one invoice: 800 + 5% GST = **amount 840.00**, `PENDING` |
| 11 | patient1 | `PATCH /api/billing/bills/{id}/payment` (5.10) | **200**, `PAID` |
| 12 | finance | `GET /api/billing/reports/summary` | 200 - `totalRevenue` 840.00, `paidCount` 1 |
| 13 | reception | `POST /api/appointments` with `patientId` (5.7) | 201 - booked for the patient |
| 14 | patient1 | `PATCH /api/appointments/{id}/cancel` on a BOOKED visit | 200, status `CANCELLED`; slot becomes free again |

(Invoice maths: `(fee + additionalCharges - discount) x 1.05`. Video visit with Dr. Anil Sharma: 600 -> 630.00.)

## 7. Role permission checks

Log in as each role and call the endpoint. **403** = correctly blocked.

| Call | patient | doctor | reception | facility | billing | finance | admin | super |
|---|---|---|---|---|---|---|---|---|
| `GET /api/users` | 403 | 403 | 403 | 403 | 403 | 403 | 200 | 200 |
| `POST /api/users` (role DOCTOR) | 403 | 403 | 403 | 201 | 403 | 403 | 201 | 201 |
| `POST /api/users` (role ADMIN) | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 201 |
| `POST /api/hospitals` | 403 | 403 | 403 | 201 | 403 | 403 | 201 | 201 |
| `POST /api/doctors` | 403 | 403 | 403 | 201 | 403 | 403 | 201 | 201 |
| `POST /api/doctors/{id}/availability` | 403 | 200* (own) | 403 | 201 | 403 | 403 | 201 | 201 |
| `POST /api/appointments` | 201 | 403 | 201 | 201 | 403 | 403 | 201 | 201 |
| `PATCH /api/appointments/{id}/complete` | 403 | 200* (own) | 403 | 403 | 403 | 403 | 200 | 200 |
| `POST /api/billing/bills` | 403 | 403 | 403 | 403 | 201 | 403 | 201 | 201 |
| `PATCH /api/billing/bills/{id}/adjust` | 403 | 403 | 403 | 403 | 200 | 200 | 200 | 200 |
| `GET /api/billing/reports/summary` | 403 | 403 | 403 | 403 | 200 | 200 | 200 | 200 |

\* a doctor can only act on his own profile / appointments - another doctor's id gives 403.

## 8. Negative / validation tests

| Test | Request | Expected |
|---|---|---|
| Wrong password | `POST /api/auth/login` with a bad password | 401 |
| Account lock | 5 wrong passwords in a row for one email, then the right one | locked for 15 minutes |
| Weak password | register with `"password": "abc"` | 400 - must be 8+ chars with letter and number |
| Duplicate email | register `patient1@medicare.test` again | 409 "already registered" |
| No token | `GET /api/appointments` without Authorize | 401 |
| Patient creating a doctor | patient token on `POST /api/doctors` | 403 |
| Slot in the past | add availability with yesterday's date | 400 "Date cannot be in the past" |
| Duplicate slots | add the same availability twice | 409 "These slots already exist" |
| More than 90 days | `untilDate` 120 days ahead | 400 |
| Remove a booked slot | `DELETE /api/doctors/1/availability/{bookedSlotId}` | 409 |
| Video not offered | book `ONLINE` with Dr. Sneha Rao (OFFLINE only) | 400 |
| Bad mode | `"consultationMode": "PHONE"` | 400 - must be ONLINE or OFFLINE |
| Patient reads another invoice | patient2 on `GET /api/billing/bills/{patient1 bill}` | 403 |
| Patient marks CANCELLED | patient on payment endpoint with `CANCELLED` | 403 "Patients can only pay their own invoices" |
| Pay twice | pay the same invoice a second time | 409 "Invoice is already paid" |
| Doctor edits another doctor | doctor1 on `POST /api/doctors/2/availability` | 403 "You can only manage your own profile and schedule" |
| Duplicate doctor email | create doctor with `doctor1@medicare.test` again | 409 |
| Change own role | admin `PATCH /api/users/{ownId}/role` | 400 "cannot change your own role" |
| Admin touching Super Admin | admin `PATCH /api/users/1/enabled` | 403 "Only a Super Admin..." |
| Missing required field | hospital without `city` or `latitude` | 400 |

## 9. Start over

`reset-data.bat` / `./reset-data.sh` drops and recreates the four databases (stop the services first), then restart and run `node testing/seed-test-data.mjs` again.

## 10. Notes

* The example dates in Swagger (`2026-11-30` ...) are fixed text: edit them if they are in the past when you test. The seed script always uses live dates.
* Swagger UI is open (no login) like the actuator health endpoint; the API calls themselves still require the JWT and the same roles. Before a real production deployment set `springdoc.swagger-ui.enabled=false` and `springdoc.api-docs.enabled=false` (or protect `/swagger-ui/**`).
* Swagger "Try it out" goes through the gateway, so the gateway JWT check and the role checks in each service are exactly what you are testing.
