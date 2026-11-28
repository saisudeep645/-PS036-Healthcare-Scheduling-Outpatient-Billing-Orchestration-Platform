# MediCare PS036 — Healthcare Scheduling & Outpatient Billing Platform

React + Vite · Spring Boot **3.5.13** · Spring Cloud **2025.0.2** (Gateway, Eureka, OpenFeign) · PostgreSQL · JWT role-based security.
Works with Java 17 – 25.

```
React (5173) ──► API Gateway (8080) ──► auth-service (8081)        ─► medicare_auth
                     │  JWT + CORS           doctor-service (8082)      ─► medicare_doctor   (hospitals, doctors, slots)
                     │  lb://                appointment-service (8083) ─► medicare_appointment (bookings, prescriptions, notifications)
                     ▼                       billing-service (8084)     ─► medicare_billing
               Eureka (8761)
```

## 1. First run
1. Install JDK 17+, Maven 3.9+, Node 18+, PostgreSQL 14+.
2. Create the empty databases: `psql -U postgres -f database/init-databases.sql`
   (or `docker compose up -d`). Default DB login is in each service's `application.properties`
   (override with `DB_USERNAME` / `DB_PASSWORD`).
3. Start the backend: `run-backend.bat` (Windows) or `./run-backend.sh`. Order: Eureka → auth, doctor, appointment, billing → gateway.
4. Frontend: `cd frontend && npm install && npm run dev` → http://localhost:5173
5. Sign in with the Super Admin from **CREDENTIALS.md**, then add hospitals, doctors and staff inside the app.

A fresh install has **no demo accounts and no demo data**. The only account is the Super Admin.

## 1b. Swagger UI + test data
* **Swagger UI (all services in one page): http://localhost:8080/swagger-ui.html** - pick a service in the top-right dropdown, log in with `POST /api/auth/login`, paste the token under **Authorize**, then use *Try it out* (request bodies are pre-filled).
* **All test accounts, hospitals, doctors, request bodies and an end-to-end test script: [`testing/TEST-DATA.md`](testing/TEST-DATA.md)**
* Load everything with one command (backend running): `node testing/seed-test-data.mjs` (add `--flow` to also run book > prescribe > invoice > pay).

## 2. Reset all data
Stop the services, then run `reset-data.bat` (Windows) or `./reset-data.sh` — it drops and recreates the four databases.
On the next start the Super Admin is created again.
Optional fictional sample hospitals/doctors: set `SEED_SAMPLE_DATA=true` before starting doctor-service.

## 3. What each role can do
| Role | Can do |
|---|---|
| PATIENT | Find hospitals (by disease, distance, rating), book video or in-person visits, cancel/reschedule, prescriptions, pay invoices |
| DOCTOR | Own profile & fees, availability (incl. repeating weekly slots), complete consultations + prescribe |
| RECEPTIONIST | Register patients, book / reschedule / cancel for anyone |
| FACILITY_ADMIN | Hospitals, doctors (with logins), schedules, doctor & receptionist logins |
| BILLING | Generate / adjust invoices, record payments |
| FINANCE_MANAGER | Revenue reports, adjust invoices, record payments |
| ADMIN | All users except administrators, hospitals, doctors, password resets |
| SUPER_ADMIN | Everything incl. administrator accounts |

All rules are enforced in the backend (JWT validated at the gateway and again in every service).

## 4. Account security
* Public sign-up only creates patients.
* Accounts made or reset by an administrator use a temporary password and **must be changed at first sign-in** (Account page).
* Passwords: 8+ characters with a letter and a number. 5 wrong attempts lock an e-mail for 15 minutes.
* Production: set `JWT_SECRET` (32+ chars), `INTERNAL_KEY`, `DB_PASSWORD`, `MEDICARE_ADMIN_PASSWORD`, `CORS_ORIGINS` (your front-end URL).

## 5. Patient journey features
Public hospital search (disease → speciality, nearest / rating / fee, 24x7, video), video consultations (Jitsi room link),
prescriptions in-app + optional e-mail, notifications, calendar (.ics) download, printable invoices.

### Optional real e-mail
Set before starting appointment-service: `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT=587`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`,
`SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH=true`, `SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE=true`, `MEDICARE_MAIL_FROM`.

## 6. Tests, load balancing, deployment
* `mvn test` in billing-service / appointment-service; Postman collection in `postman/`; Swagger UI at `/swagger-ui.html` (see section 1b).
* Swagger is open without login (the API calls still need a JWT). To switch it off in production set `springdoc.swagger-ui.enabled=false` and `springdoc.api-docs.enabled=false`.
* Second instance of a service: `mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=8092` — Eureka lists both, the gateway round-robins.
* Build: `mvn clean package` per service; frontend `npm run build` → serve `frontend/dist`, set `VITE_API_URL`.
* Still needed for real production: HTTPS, audit logging, Flyway migrations, a managed secret store.

## 7. Troubleshooting
* `password authentication failed` → set `DB_PASSWORD` (or edit the default in `application.properties`).
* `database "medicare_auth" does not exist` → run `database/init-databases.sql`.
* Login page says cannot reach server → gateway (8080) not running.
* Doctor dashboard says no profile → the doctor profile e-mail must equal the doctor's login e-mail (the Doctors tab does this for you).
* Still seeing old demo users → run the reset script (the databases kept your old data).
* Port in use → `--server.port=XXXX`.
