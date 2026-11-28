# Architecture

* **Frontend** — React 18 + Vite. Axios sends the JWT as `Authorization: Bearer …` to the gateway only.
* **API Gateway (8080)** — Spring Cloud Gateway. Global filter validates the JWT; routes `lb://SERVICE-NAME` through Eureka with client-side load balancing; CORS for the React origin.
* **Eureka (8761)** — service registry/discovery.
* **auth-service** — users, BCrypt passwords, JWT issuing (claims: `uid`, `name`, `role`), user/role administration.
* **doctor-service** — doctor profiles, availability slots, atomic slot reservation (`UPDATE … WHERE booked = false`).
* **appointment-service** — booking lifecycle. Calls Doctor (reserve/release) and Billing (invoice on completion) via OpenFeign; forwards the caller's JWT.
* **billing-service** — invoices (fee + charges − discount + 5% tax), payment status, finance reports. Accepts an internal service key for the Appointment → Billing call.

## Workflow
1. Login → JWT (role inside).
2. Patient/receptionist books → appointment-service → `POST doctor-service /slots/{id}/reserve` → 409 if already taken → appointment saved.
3. Doctor completes → appointment-service marks COMPLETED → `POST billing-service /internal/bills`.
4. Billing/finance adjust and record payment; patient can pay and print the invoice.

## Security layers
1. Gateway rejects missing/invalid JWT.
2. Each service re-validates the JWT and applies `@PreAuthorize` role checks.
3. Data-level checks (patient sees own records; doctor sees own appointments and slots).
4. Privileged roles cannot be self-assigned; only SUPER_ADMIN manages ADMIN accounts.

## Databases (one per service)
`medicare_auth`, `medicare_doctor`, `medicare_appointment`, `medicare_billing` — see `database/schema.sql`.
