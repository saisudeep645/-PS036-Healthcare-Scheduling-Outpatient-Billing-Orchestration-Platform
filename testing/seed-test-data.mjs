#!/usr/bin/env node
/**
 * MediCare - one-command test data loader (Node 18+, no npm install needed).
 *
 *   node testing/seed-test-data.mjs            -> creates users, hospitals, doctors and slots
 *   node testing/seed-test-data.mjs --flow     -> same, then runs a full booking -> prescription -> invoice -> payment flow
 *   BASE_URL=http://localhost:8080 node testing/seed-test-data.mjs
 *
 * Safe to run more than once: things that already exist are skipped.
 * Everything goes through the API gateway (port 8080), exactly like Swagger UI or the React app.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const BASE = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const DATA = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'test-data.json'), 'utf8'));
const RUN_FLOW = process.argv.includes('--flow');

let failures = 0;
const ok = (m) => console.log('  \u2714 ' + m);
const skip = (m) => console.log('  - ' + m + ' (already exists, skipped)');
const bad = (m) => { failures++; console.log('  \u2716 ' + m); };
const head = (m) => console.log('\n' + m);

async function api(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    console.error(`\nCannot reach ${BASE} (${e.cause?.code || e.message}). Start Eureka, the 4 services and the gateway first (run-backend.bat / run-backend.sh).`);
    process.exit(1);
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

const msg = (r) => (r.data && (r.data.message || r.data.error)) || JSON.stringify(r.data);

async function login(email, password) {
  const r = await api('POST', '/api/auth/login', { email, password });
  if (r.status !== 200) throw new Error(`Login failed for ${email}: ${r.status} ${msg(r)}`);
  return r.data.token;
}

function isoDate(d) { return d.toISOString().slice(0, 10); }
function localDate(offsetDays) {
  const d = new Date(); d.setDate(d.getDate() + offsetDays);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000);
}

async function main() {
  console.log(`MediCare test-data loader -> ${BASE}`);

  head('1. Sign in as Super Admin');
  const sa = await login(DATA.superAdmin.email, DATA.superAdmin.password);
  ok(DATA.superAdmin.email);

  head('2. Staff and doctor login accounts (POST /api/users)');
  for (const u of [...DATA.staffUsers, ...DATA.doctorUsers]) {
    const r = await api('POST', '/api/users', { ...u, password: DATA.password }, sa);
    if (r.status === 201) ok(`${u.role.padEnd(16)} ${u.email}`);
    else if (r.status === 409) skip(u.email);
    else bad(`${u.email}: ${r.status} ${msg(r)}`);
  }

  head('3. Patients');
  for (const p of DATA.patientsSelfRegister) {
    const r = await api('POST', '/api/auth/register', { ...p, password: DATA.password });
    if (r.status === 201) ok(`self-registered ${p.email}`);
    else if (r.status === 409) skip(p.email);
    else bad(`${p.email}: ${r.status} ${msg(r)}`);
  }
  const reception = DATA.staffUsers.find((u) => u.role === 'RECEPTIONIST');
  let recToken = null;
  try { recToken = await login(reception.email, DATA.password); } catch (e) { bad(e.message); }
  for (const p of DATA.patientsByReceptionist) {
    if (!recToken) break;
    const r = await api('POST', '/api/users/patients', { ...p, password: DATA.password }, recToken);
    if (r.status === 201) ok(`registered by receptionist ${p.email}`);
    else if (r.status === 409) skip(p.email);
    else bad(`${p.email}: ${r.status} ${msg(r)}`);
  }

  head('4. Hospitals (POST /api/hospitals)');
  const existingH = (await api('GET', '/api/hospitals')).data || [];
  const hospitalId = {};
  for (const h of DATA.hospitals) {
    const found = existingH.find((x) => x.name === h.name);
    if (found) { hospitalId[h.name] = found.id; skip(h.name); continue; }
    const r = await api('POST', '/api/hospitals', h, sa);
    if (r.status === 201) { hospitalId[h.name] = r.data.id; ok(`#${r.data.id} ${h.name}`); }
    else bad(`${h.name}: ${r.status} ${msg(r)}`);
  }

  head('5. Doctor profiles (POST /api/doctors)');
  const existingD = (await api('GET', '/api/doctors', undefined, sa)).data || [];
  const doctorId = {};
  for (const d of DATA.doctors) {
    const found = existingD.find((x) => (x.email || '').toLowerCase() === d.email.toLowerCase());
    if (found) { doctorId[d.email] = found.id; skip(d.name); continue; }
    const { hospitalName, ...rest } = d;
    const body = { ...rest, facility: hospitalName, hospitalId: hospitalId[hospitalName] };
    const r = await api('POST', '/api/doctors', body, sa);
    if (r.status === 201) { doctorId[d.email] = r.data.id; ok(`#${r.data.id} ${d.name} (${d.specialization})`); }
    else bad(`${d.name}: ${r.status} ${msg(r)}`);
  }

  head('6. Availability slots (POST /api/doctors/{id}/availability)');
  const s = DATA.slots;
  const start = isoDate(localDate(1));
  const until = isoDate(localDate(1 + s.daysAhead));
  for (const d of DATA.doctors) {
    const id = doctorId[d.email];
    if (!id) continue;
    const r = await api('POST', `/api/doctors/${id}/availability`, {
      date: start, startTime: s.startTime, endTime: s.endTime, slotMinutes: s.slotMinutes, untilDate: until, weekdays: s.weekdays,
    }, sa);
    if (r.status === 201) ok(`${d.name}: ${r.data.length} slots, ${start} -> ${until} (Mon-Fri ${s.startTime.slice(0, 5)}-${s.endTime.slice(0, 5)})`);
    else if (r.status === 409) skip(`${d.name} slots`);
    else bad(`${d.name}: ${r.status} ${msg(r)}`);
  }

  if (RUN_FLOW) await flow(doctorId);

  console.log(failures ? `\nFinished with ${failures} problem(s) - see \u2716 lines above.` : '\nAll done. Open http://localhost:8080/swagger-ui.html and sign in with any account from testing/TEST-DATA.md');
  process.exit(failures ? 1 : 0);
}

async function flow(doctorId) {
  head('7. End-to-end flow (book -> complete + prescription -> invoice -> pay -> report)');
  const F = DATA.flow;
  const p1 = DATA.patientsSelfRegister[0].email;
  const doc = DATA.doctors[0];
  try {
    const pat = await login(p1, DATA.password);
    const slots = await api('GET', `/api/doctors/${doctorId[doc.email]}/availability`, undefined, pat);
    const free = (Array.isArray(slots.data) ? slots.data : []).find((x) => !x.booked);
    if (!free) { bad('no free slot found for ' + doc.name); return; }

    const book = await api('POST', '/api/appointments', { slotId: free.id, ...F.booking }, pat);
    if (book.status !== 201) { bad(`booking: ${book.status} ${msg(book)}`); return; }
    ok(`patient booked appointment #${book.data.id} (slot #${free.id}, status ${book.data.status})`);

    const dtok = await login(doc.email, DATA.password);
    const done = await api('PATCH', `/api/appointments/${book.data.id}/complete`, F.consultation, dtok);
    if (done.status !== 200) { bad(`complete: ${done.status} ${msg(done)}`); return; }
    ok(`doctor completed it with a prescription (status ${done.data.status})`);

    const rx = await api('GET', `/api/appointments/${book.data.id}/prescription`, undefined, pat);
    rx.status === 200 ? ok(`patient can read the prescription (${(rx.data.medicines || []).length} medicines)`) : bad(`prescription: ${rx.status} ${msg(rx)}`);

    const bills = await api('GET', '/api/billing/bills', undefined, pat);
    const bill = (bills.data || []).find((b) => b.appointmentId === book.data.id) || (bills.data || [])[0];
    if (!bill) { bad('invoice was not generated'); return; }
    ok(`invoice #${bill.id} auto-generated, total ${bill.amount} (${bill.paymentStatus})`);

    const pay = await api('PATCH', `/api/billing/bills/${bill.id}/payment`, F.payment, pat);
    pay.status === 200 ? ok(`patient paid invoice #${bill.id} (${pay.data.paymentStatus})`) : bad(`payment: ${pay.status} ${msg(pay)}`);

    const fin = DATA.staffUsers.find((u) => u.role === 'FINANCE_MANAGER');
    const ftok = await login(fin.email, DATA.password);
    const rep = await api('GET', '/api/billing/reports/summary', undefined, ftok);
    rep.status === 200 ? ok('finance manager revenue summary: ' + JSON.stringify(rep.data)) : bad(`report: ${rep.status} ${msg(rep)}`);
  } catch (e) {
    bad(e.message);
  }
}

main();
