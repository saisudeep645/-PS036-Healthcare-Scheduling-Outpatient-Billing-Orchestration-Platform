import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../components/icons';
import LocationBar from '../components/LocationBar';
import { HospitalCard, MapHospitalCard } from '../components/Hospital';
import { Alert, Spinner } from '../components/ui';
import { errMsg } from '../services/api';
import { hospitalService } from '../services/hospitalService';
import { usePatientLocation } from '../services/location';

const SORTS = [['nearest', 'Nearest'], ['rating', 'Top rated'], ['fee', 'Lowest fee']];
const RATINGS = [['', 'Any'], ['4', '4.0+'], ['4.5', '4.5+']];

export default function HospitalSearch() {
  const [sp, setSp] = useSearchParams();
  const geo = usePatientLocation();
  const { loc } = geo;
  const [text, setText] = useState(sp.get('q') || sp.get('disease') || '');
  const [specs, setSpecs] = useState([]);
  const [rows, setRows] = useState(null);
  const [mapRows, setMapRows] = useState([]);
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState('');
  const [err, setErr] = useState('');

  const param = (k) => sp.get(k) || '';
  const set = (patch) => {
    const next = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v === '' || v === false || v == null ? next.delete(k) : next.set(k, String(v))));
    setSp(next, { replace: true });
  };

  useEffect(() => { hospitalService.specializations().then(setSpecs).catch(() => {}); }, []);

  // typing searches by disease/symptom first (the server maps it to specialities); plain hospital names work too
  useEffect(() => {
    const t = setTimeout(() => {
      const v = text.trim();
      const cur = sp.get('disease') || sp.get('q') || '';
      if (v !== cur) set({ disease: v, q: '' });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const sort = param('sort') || (loc ? 'nearest' : 'rating');
  const query = useMemo(() => ({
    q: param('q'), disease: param('disease'), specialization: param('specialization'),
    minRating: param('minRating'), emergency: param('emergency') === 'true', online: param('online') === 'true',
    radiusKm: param('radiusKm') || (loc ? '25' : ''), sort, lat: loc?.lat, lng: loc?.lng,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [sp, loc?.lat, loc?.lng, sort]);

  useEffect(() => {
    let live = true;
    setRows(null); setErr('');
    setMapRows([]); setMapError('');
    hospitalService.search(query)
      .then(async (r) => {
        // a typed word that is not a disease may be a hospital / area name: retry as free text
        if (r.length === 0 && query.disease && !query.q) {
          const byName = await hospitalService.search({ ...query, disease: '', q: query.disease });
          if (live && byName.length) { setRows(byName); return; }
        }
        if (live) setRows(r);
        if (live && r.length === 0 && loc && !query.disease && !query.specialization && !query.online && !query.emergency) {
          setMapLoading(true);
          hospitalService.nearbyMapHospitals({ lat: loc.lat, lng: loc.lng, radiusKm: query.radiusKm || 25 })
            .then((nearby) => { if (live) setMapRows(nearby); })
            .catch((e) => { if (live) setMapError(e.message); })
            .finally(() => { if (live) setMapLoading(false); });
        }
      })
      .catch((e) => { if (live) { setErr(errMsg(e)); setRows([]); } });
    return () => { live = false; };
  }, [query]);

  const highlight = [param('specialization'), param('disease')].filter(Boolean);
  const nearestOff = sort === 'nearest' && !loc;
  const mapSrc = loc
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${loc.lng - 0.12}%2C${loc.lat - 0.09}%2C${loc.lng + 0.12}%2C${loc.lat + 0.09}&layer=mapnik&marker=${loc.lat}%2C${loc.lng}`
    : '';

  return (
    <main className="search-page">
      <div className="search-head">
        <div className="section-in">
          <h1>Find hospitals</h1>
          <div className="search-bar">
            <Icon name="search" size={18} />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Disease, symptom, hospital or area" aria-label="Search" />
          </div>
          <LocationBar geo={geo} compact />
        </div>
      </div>

      <div className="section-in search-body">
        <aside className="filters-panel" aria-label="Filters">
          <h3><Icon name="activity" size={16} /> Filters</h3>
          <label>Speciality
            <select value={param('specialization')} onChange={(e) => set({ specialization: e.target.value })}>
              <option value="">All specialities</option>
              {specs.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <div className="field"><span>Minimum rating</span>
            <div className="seg">
              {RATINGS.map(([v, l]) => <button key={l} className={param('minRating') === v ? 'on' : ''} onClick={() => set({ minRating: v })}>{l}</button>)}
            </div>
          </div>
          <label>Within distance
            <select value={param('radiusKm') || (loc ? '25' : '')} onChange={(e) => set({ radiusKm: e.target.value })} disabled={!loc}>
              <option value="">Any distance</option>
              {[5, 10, 25, 50, 100].map((k) => <option key={k} value={k}>{k} km</option>)}
            </select>
          </label>
          {!loc && <p className="muted small-t">Set your location to filter by distance.</p>}
          <label className="check"><input type="checkbox" checked={param('online') === 'true'} onChange={(e) => set({ online: e.target.checked })} /> Video consultation available</label>
          <label className="check"><input type="checkbox" checked={param('emergency') === 'true'} onChange={(e) => set({ emergency: e.target.checked })} /> 24x7 emergency</label>
          <button className="btn wide" onClick={() => { setText(''); setSp({}, { replace: true }); }}>Reset filters</button>
        </aside>

        <section>
          {loc && (
            <div className="location-map card">
              <div className="row between">
                <div>
                  <h3>Hospitals near {loc.shortLabel || loc.label}</h3>
                  <p className="muted">Choose a worldwide location above to find the closest hospitals.</p>
                </div>
                <a className="btn small" href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=12/${loc.lat}/${loc.lng}`} target="_blank" rel="noreferrer">
                  Open larger map
                </a>
              </div>
              <iframe title={`Map near ${loc.shortLabel || loc.label}`} src={mapSrc} loading="lazy" />
            </div>
          )}
          <div className="result-bar">
            <strong>{rows === null ? 'Searching…' : `${rows.length} hospital${rows.length === 1 ? '' : 's'} found`}</strong>
            <div className="seg" role="tablist" aria-label="Sort by">
              {SORTS.map(([v, l]) => <button key={v} className={sort === v ? 'on' : ''} onClick={() => set({ sort: v })}>{l}</button>)}
            </div>
          </div>
          {nearestOff && <Alert type="ok">Showing top-rated first. Tap “Use my location” above to sort by distance.</Alert>}
          <Alert>{err}</Alert>
          {rows === null ? <Spinner label="Finding hospitals…" /> : rows.length === 0 ? (
            <div className="empty-state">
              <Icon name="search" size={34} />
              <h3>No hospitals match</h3>
              <p className="muted">Try a different disease, widen the distance or lower the minimum rating.</p>
            </div>
          ) : (
            <div className="hosp-list">{rows.map((h) => <HospitalCard key={h.id} h={h} highlight={highlight} />)}</div>
          )}
          {rows?.length === 0 && loc && !query.disease && !query.specialization && !query.online && !query.emergency && (
            <section className="map-results">
              <div className="row between">
                <div>
                  <h2>Nearby hospitals on the map</h2>
                  <p className="muted">No MediCare-registered hospitals were found here. These nearby places come from OpenStreetMap.</p>
                </div>
                {mapLoading && <Spinner label="Loading nearby hospitals…" />}
              </div>
              <Alert>{mapError}</Alert>
              {!mapLoading && mapRows.length === 0 && !mapError && <p className="empty">No mapped hospitals were found within this area.</p>}
              <div className="hosp-list">{mapRows.map((h) => <MapHospitalCard key={h.id} h={h} />)}</div>
            </section>
          )}
        </section>
      </div>
    </main>
  );
}
