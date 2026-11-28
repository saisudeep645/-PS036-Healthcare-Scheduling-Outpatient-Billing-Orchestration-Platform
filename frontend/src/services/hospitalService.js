import { publicApi } from './api';

const clean = (p = {}) =>
  Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false));

/** Public hospital discovery (no login needed). */
export const hospitalService = {
  search: (params) => publicApi.get('/api/hospitals', { params: clean(params) }).then((r) => r.data),
  nearbyMapHospitals: async ({ lat, lng, radiusKm = 25 }) => {
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return [];
    const radius = Math.max(1000, Math.min(Number(radiusKm) * 1000, 50000));
    const query = `[out:json][timeout:12];(nwr["amenity"="hospital"](around:${radius},${lat},${lng});nwr["healthcare"="hospital"](around:${radius},${lat},${lng}););out center tags;`;
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: query,
    });
    if (!response.ok) throw new Error('Nearby map hospitals are temporarily unavailable.');
    const data = await response.json();
    const seen = new Set();
    return (data.elements || []).map((place) => {
      const tags = place.tags || {};
      const latitude = place.lat ?? place.center?.lat;
      const longitude = place.lon ?? place.center?.lon;
      return {
        id: `osm-${place.type}-${place.id}`,
        name: tags.name || tags['name:en'] || 'Hospital near selected location',
        area: [tags['addr:street'], tags['addr:city']].filter(Boolean).join(', '),
        city: tags['addr:city'] || '',
        type: 'Nearby map listing',
        latitude,
        longitude,
        distanceKm: distanceBetween(Number(lat), Number(lng), latitude, longitude),
        phone: tags.phone || tags['contact:phone'] || '',
        website: tags.website || tags['contact:website'] || '',
        specialties: [],
        source: 'openstreetmap',
      };
    }).filter((place) => {
      if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return false;
      const key = `${place.name.toLowerCase()}-${place.latitude.toFixed(4)}-${place.longitude.toFixed(4)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 30);
  },
  get: (id, loc) =>
    publicApi.get(`/api/hospitals/${id}`, { params: clean({ lat: loc?.lat, lng: loc?.lng }) }).then((r) => r.data),
  doctors: (id, params) => publicApi.get(`/api/hospitals/${id}/doctors`, { params: clean(params) }).then((r) => r.data),
  diseases: () => publicApi.get('/api/hospitals/diseases').then((r) => r.data),
  specializations: () => publicApi.get('/api/hospitals/specializations').then((r) => r.data),
};

function distanceBetween(lat1, lng1, lat2, lng2) {
  const rad = (value) => (value * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Shown if the diseases endpoint is unreachable, so the home page never looks empty. */
export const FALLBACK_CONDITIONS = [
  { name: 'Heart problems', specialization: 'Cardiology', icon: '❤️' },
  { name: 'Skin & hair', specialization: 'Dermatology', icon: '🧴' },
  { name: 'Bone & joint pain', specialization: 'Orthopedics', icon: '🦴' },
  { name: 'Child health', specialization: 'Pediatrics', icon: '👶' },
  { name: 'Diabetes & thyroid', specialization: 'Endocrinology', icon: '🩸' },
  { name: 'Fever, cold & infections', specialization: 'General Medicine', icon: '🤒' },
  { name: 'Brain & nerves', specialization: 'Neurology', icon: '🧠' },
  { name: 'Eye care', specialization: 'Ophthalmology', icon: '👁️' },
];
