import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { CITIES, searchLocations } from '../services/location';
import { Alert, Card, Empty } from './ui';

const TYPES = ['Clinic', 'Specialty Clinic', 'Multi-speciality Hospital', 'Super-speciality Hospital', 'Specialty Hospital'];
const empty = {
  name: '', type: 'Multi-speciality Hospital', address: '', area: '', city: '', state: '', pincode: '',
  latitude: '', longitude: '', phone: '', emergency24x7: false, openHours: '', specialties: '', about: '',
};

/** Add / edit / deactivate the hospitals that patients can discover. */
export default function HospitalManager() {
  const [hospitals, setHospitals] = useState(null);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({});
  const [found, setFound] = useState('');

  const load = () => api.get('/api/hospitals').then((r) => setHospitals(r.data)).catch((e) => setMsg({ error: errMsg(e) }));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const findOnMap = async () => {
    setMsg({}); setFound('');
    const query = [form.name, form.address, form.area, form.city, form.state, 'India'].filter(Boolean).join(', ');
    try {
      let places = await searchLocations(query);
      if (!places.length) places = await searchLocations([form.area, form.city, form.state].filter(Boolean).join(', '));
      if (!places.length) return setMsg({ error: 'Could not find that place. Pick the city centre or enter the coordinates manually.' });
      const p = places[0];
      setForm((f) => ({ ...f, latitude: p.lat.toFixed(6), longitude: p.lng.toFixed(6) }));
      setFound(p.shortLabel || p.label);
    } catch (e) { setMsg({ error: errMsg(e) }); }
  };
  const useCity = (e) => {
    const c = CITIES.find((x) => x.label === e.target.value);
    if (c) { setForm((f) => ({ ...f, city: c.label, latitude: String(c.lat), longitude: String(c.lng) })); setFound(`${c.label} city centre`); }
  };
  const useMyLocation = () => {
    if (!navigator.geolocation) return setMsg({ error: 'This browser cannot share its location.' });
    navigator.geolocation.getCurrentPosition(
      (pos) => { setForm((f) => ({ ...f, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) })); setFound('Your current location'); },
      () => setMsg({ error: 'Location permission was denied.' }),
    );
  };

  const submit = async (e) => {
    e.preventDefault(); setMsg({});
    const body = {
      ...form,
      latitude: Number(form.latitude), longitude: Number(form.longitude),
      specialties: form.specialties.split(',').map((s) => s.trim()).filter(Boolean).join(','),
    };
    if (!Number.isFinite(body.latitude) || !Number.isFinite(body.longitude) || form.latitude === '' || form.longitude === '') {
      return setMsg({ error: 'Add the location: use “Find on map”, pick a city, or type latitude and longitude.' });
    }
    try {
      if (editId) await api.put(`/api/hospitals/${editId}`, body);
      else await api.post('/api/hospitals', body);
      setForm(empty); setEditId(null); setFound(''); setMsg({ ok: editId ? 'Hospital updated' : 'Hospital added' }); load();
    } catch (err) { setMsg({ error: errMsg(err) }); }
  };
  const edit = (h) => {
    setEditId(h.id); setFound(''); window.scrollTo({ top: 0, behavior: 'smooth' });
    setForm({
      name: h.name, type: h.type || TYPES[2], address: h.address || '', area: h.area || '', city: h.city || '', state: h.state || '',
      pincode: h.pincode || '', latitude: String(h.latitude), longitude: String(h.longitude), phone: h.phone || '',
      emergency24x7: !!h.emergency24x7, openHours: h.openHours || '', specialties: (h.specialties || []).join(', '), about: h.about || '',
    });
  };
  const remove = async (h) => {
    if (!window.confirm(`Remove ${h.name} from the public listing?`)) return;
    try { await api.delete(`/api/hospitals/${h.id}`); load(); } catch (err) { setMsg({ error: errMsg(err) }); }
  };

  return (
    <>
      <Card title={editId ? 'Edit hospital' : 'Add a hospital or clinic'}>
        <form onSubmit={submit}>
          <div className="grid-form">
            <input placeholder="Hospital / clinic name *" value={form.name} onChange={set('name')} required />
            <select value={form.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            <input placeholder="Street address" value={form.address} onChange={set('address')} />
            <input placeholder="Area / locality" value={form.area} onChange={set('area')} />
            <input placeholder="City *" value={form.city} onChange={set('city')} required />
            <input placeholder="State" value={form.state} onChange={set('state')} />
            <input placeholder="Pincode" value={form.pincode} onChange={set('pincode')} />
            <input placeholder="Phone" value={form.phone} onChange={set('phone')} />
            <input placeholder="Opening hours (e.g. Mon-Sat 9 AM - 8 PM)" value={form.openHours} onChange={set('openHours')} />
            <input placeholder="Departments, comma separated (Cardiology, Neurology)" value={form.specialties} onChange={set('specialties')} />
          </div>
          <label className="check"><input type="checkbox" checked={form.emergency24x7} onChange={set('emergency24x7')} /> 24x7 emergency care</label>
          <label>About
            <input placeholder="One or two lines patients will see" maxLength={500} value={form.about} onChange={set('about')} />
          </label>
          <div className="loc-box">
            <strong>Map location *</strong>
            <div className="row">
              <button type="button" className="btn small" onClick={findOnMap}>Find on map</button>
              <select onChange={useCity} value="" aria-label="Use a city centre">
                <option value="">Use a city centre…</option>
                {CITIES.map((c) => <option key={c.label}>{c.label}</option>)}
              </select>
              <button type="button" className="btn small" onClick={useMyLocation}>Use my location</button>
            </div>
            <div className="row">
              <input type="number" step="any" placeholder="Latitude" value={form.latitude} onChange={set('latitude')} required />
              <input type="number" step="any" placeholder="Longitude" value={form.longitude} onChange={set('longitude')} required />
            </div>
            {found && <span className="muted">Found: {found}</span>}
            <span className="muted">Used to show the nearest hospitals and driving directions to patients.</span>
          </div>
          <Alert>{msg.error}</Alert>
          <Alert type="ok">{msg.ok}</Alert>
          <div className="row">
            <button className="btn primary">{editId ? 'Save changes' : 'Add hospital'}</button>
            {editId && <button type="button" className="btn" onClick={() => { setEditId(null); setForm(empty); setFound(''); }}>Cancel edit</button>}
          </div>
        </form>
      </Card>

      <Card title="Listed hospitals">
        {hospitals === null ? <Empty>Loading…</Empty> : hospitals.length === 0 ? <Empty>No hospitals yet. Add the first one above, then add its doctors.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>City</th><th>Departments</th><th>Doctors</th><th></th></tr></thead>
              <tbody>
                {hospitals.map((h) => (
                  <tr key={h.id}>
                    <td>{h.name}<br /><span className="muted">{h.type}</span></td>
                    <td>{h.area ? `${h.area}, ` : ''}{h.city}</td>
                    <td>{(h.specialties || []).join(', ') || '—'}</td>
                    <td>{h.doctorCount}</td>
                    <td className="actions">
                      <button className="btn small" onClick={() => edit(h)}>Edit</button>
                      <button className="btn small danger" onClick={() => remove(h)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
