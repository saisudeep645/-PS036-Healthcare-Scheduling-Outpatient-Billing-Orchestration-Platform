# API endpoints (all via http://localhost:8080)

| Method | Endpoint | Roles | Purpose |
|---|---|---|---|
| POST | /api/auth/register | public | Register a patient |
| POST | /api/auth/login | public | Login, returns JWT |
| GET | /api/auth/me | any | Current user |
| GET | /api/users | ADMIN, SUPER_ADMIN | List users |
| POST | /api/users | ADMIN*, SUPER_ADMIN | Create user with role (*not admin roles) |
| PATCH | /api/users/{id}/role | ADMIN*, SUPER_ADMIN | Change role |
| PATCH | /api/users/{id}/enabled | ADMIN*, SUPER_ADMIN | Enable / disable |
| GET/POST | /api/users/patients | RECEPTIONIST, FACILITY_ADMIN, ADMIN, SUPER_ADMIN | List / register patients |
| GET | /api/doctors | any | Search (`name`, `specialization`, `facility`, `hospitalId`, `mode`=ONLINE/OFFLINE, `minRating`, `disease`) |
| GET | /api/doctors/{id} | any | Doctor details |
| GET | /api/doctors/me | DOCTOR | Own profile |
| POST | /api/doctors | FACILITY_ADMIN, ADMIN, SUPER_ADMIN | Create doctor |
| PUT | /api/doctors/{id} | DOCTOR (own), FACILITY_ADMIN, ADMIN, SUPER_ADMIN | Update |
| DELETE | /api/doctors/{id} | FACILITY_ADMIN, ADMIN, SUPER_ADMIN | Deactivate |
| GET | /api/doctors/{id}/availability | any | Slots from today |
| POST | /api/doctors/{id}/availability | DOCTOR (own), FACILITY_ADMIN, ADMIN, SUPER_ADMIN | Add slots (`date,startTime,endTime,slotMinutes`) |
| DELETE | /api/doctors/{id}/availability/{slotId} | same | Remove an unbooked slot |
| POST | /api/doctors/slots/{slotId}/reserve | booking roles | Atomic reserve (used by Feign) |
| POST | /api/doctors/slots/{slotId}/release | booking roles | Release slot (used by Feign) |
| POST | /api/appointments | PATIENT, RECEPTIONIST, FACILITY_ADMIN, ADMIN, SUPER_ADMIN | Book (`slotId`, `consultationMode` ONLINE/OFFLINE, `concern`, `notes`). ONLINE gets a video `meetingLink` and the doctor's video fee |
| GET | /api/appointments | any (scoped) | Patient: own · Doctor: own · others: all |
| PATCH | /api/appointments/{id}/cancel | owner or staff | Cancel |
| PATCH | /api/appointments/{id}/reschedule | PATIENT, staff | Move to `newSlotId` |
| PATCH | /api/appointments/{id}/complete | DOCTOR (own), ADMIN, SUPER_ADMIN | Complete + auto-invoice. Optional body `{diagnosis, medicines[], tests, advice, followUpDate}` issues the prescription and delivers it to the patient |
| POST | /api/billing/bills | BILLING, ADMIN, SUPER_ADMIN | Generate invoice |
| GET | /api/billing/bills | PATIENT (own), staff | List |
| GET | /api/billing/bills/{id} | owner or staff | Detail |
| PATCH | /api/billing/bills/{id}/adjust | BILLING, FINANCE_MANAGER, ADMIN, SUPER_ADMIN | Charges / discount |
| PATCH | /api/billing/bills/{id}/payment | PATIENT (own, PAID), BILLING, FINANCE_MANAGER, ADMIN, SUPER_ADMIN | Payment status |
| GET | /api/billing/reports/summary | FINANCE_MANAGER, BILLING, ADMIN, SUPER_ADMIN | Revenue report |
| GET | /actuator/health | public | Health |

## Hospital discovery (public GETs — no login needed)
| Method | Endpoint | Roles | Purpose |
|---|---|---|---|
| GET | /api/hospitals | public | Search: `q`, `disease` (symptom/disease -> speciality), `specialization`, `lat`+`lng` (adds `distanceKm`), `radiusKm`, `minRating`, `emergency`, `online`, `sort`=nearest\|rating\|fee |
| GET | /api/hospitals/diseases | public | Disease / condition catalogue used for disease-based search |
| GET | /api/hospitals/specializations | public | Specialities offered by active doctors |
| GET | /api/hospitals/{id} | public | Hospital detail (+ distance when `lat`,`lng` given) |
| GET | /api/hospitals/{id}/doctors | public | Doctors (no e-mail/phone) with fees, modes, next free slot; filters `specialization`, `disease`, `mode` |
| POST / PUT / DELETE | /api/hospitals[/{id}] | FACILITY_ADMIN, ADMIN, SUPER_ADMIN | Create / update / deactivate a hospital |

## Prescriptions (medical receipts) and notifications — appointment-service
| Method | Endpoint | Roles | Purpose |
|---|---|---|---|
| GET | /api/appointments/prescriptions | PATIENT (own), DOCTOR (issued), front-office/admin | List prescriptions |
| GET | /api/appointments/{id}/prescription | patient of that visit, its doctor, front-office/admin | One prescription |
| PUT | /api/appointments/{id}/prescription | DOCTOR (own), ADMIN, SUPER_ADMIN | Add / edit after the consultation is completed (re-sends to patient) |
| POST | /api/appointments/{id}/prescription/send | same as read | E-mail another copy to the patient |
| GET | /api/appointments/notifications | any | Own in-app notifications (latest 30) |
| PATCH | /api/appointments/notifications/{id}/read, /read-all | any | Mark as read |


## Added in this version
| Method | Endpoint | Roles | Purpose |
|---|---|---|---|
| POST | /api/auth/change-password | any logged-in | Change own password (returns a new token) |
| PATCH | /api/users/{id}/password | ADMIN*, SUPER_ADMIN | Set a temporary password (user must change it) |
| POST | /api/users | FACILITY_ADMIN (DOCTOR, RECEPTIONIST only), ADMIN*, SUPER_ADMIN | Create account |
| POST | /api/doctors/{id}/availability | DOCTOR (own), FACILITY_ADMIN, ADMIN, SUPER_ADMIN | Now accepts optional `untilDate` and `weekdays` (1=Mon..7=Sun, max 90 days) for repeating schedules |
| GET | /api/hospitals, /api/hospitals/{id}, /api/hospitals/{id}/doctors | public | Hospital discovery |
| POST/PUT/DELETE | /api/hospitals | FACILITY_ADMIN, ADMIN, SUPER_ADMIN | Manage hospitals |
| GET/PUT/POST | /api/appointments/prescriptions, /{id}/prescription | patient/doctor/staff | Prescriptions |
| GET/PATCH | /api/appointments/notifications | any logged-in | In-app notifications |

## Swagger / OpenAPI
Interactive docs for every endpoint above: http://localhost:8080/swagger-ui.html (raw JSON: `/docs/auth|doctor|appointment|billing/v3/api-docs`). Test data: `testing/TEST-DATA.md`.
