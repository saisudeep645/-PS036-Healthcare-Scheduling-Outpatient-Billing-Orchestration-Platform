import { useCallback, useEffect, useState } from 'react';

/** Popular cities used when the patient does not share GPS. Coordinates are city centres. */
export const CITIES = [
  { label: 'Vijayawada', lat: 16.5062, lng: 80.648 },
  { label: 'Guntur', lat: 16.3067, lng: 80.4365 },
  { label: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 },
  { label: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { label: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { label: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { label: 'Delhi', lat: 28.6139, lng: 77.209 },
];

/** Search worldwide cities and addresses without requiring a maps API key. */
export async function searchLocations(query) {
  const value = query.trim();
  if (value.length < 2) return [];
  const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(value)}`, {
    headers: { Accept: 'application/json', 'Accept-Language': 'en' },
  });
  if (!response.ok) throw new Error('Could not search that location.');
  const places = await response.json();
  return places.map((place) => ({
    label: place.display_name,
    shortLabel: [place.name, place.address?.city || place.address?.town || place.address?.state, place.address?.country].filter(Boolean).join(', '),
    lat: Number(place.lat),
    lng: Number(place.lon),
    source: 'place',
  }));
}

const KEY = 'medicare_location';

export const loadLocation = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v && typeof v.lat === 'number' && typeof v.lng === 'number' ? v : null;
  } catch {
    return null;
  }
};
const saveLocation = (v) => {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch { /* storage blocked: location just won't persist */ }
};

/** Great-circle distance in km (same formula as the server) — used for hospital pages that don't get distance from the API. */
export function distanceKm(a, b) {
  if (!a || !b) return null;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Shared patient location: GPS ("Use my location") or a chosen city. Persisted between visits. */
export function usePatientLocation() {
  const [loc, setLocState] = useState(loadLocation);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const setLoc = useCallback((v) => {
    setLocState(v);
    saveLocation(v);
  }, []);

  // keep several components on the page (nav, search, home) in sync
  useEffect(() => {
    const onChange = () => setLocState(loadLocation());
    window.addEventListener('medicare-location', onChange);
    return () => window.removeEventListener('medicare-location', onChange);
  }, []);
  const update = useCallback((v) => {
    setLoc(v);
    window.dispatchEvent(new Event('medicare-location'));
  }, [setLoc]);

  const locate = useCallback(() => {
    setError('');
    if (!navigator.geolocation) {
      setError('Your browser cannot share location. Pick a city instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        update({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'Your current location', source: 'gps' });
      },
      (err) => {
        setLocating(false);
        setError(err.code === 1 ? 'Location permission was denied. Pick a city instead.' : 'Could not detect your location. Pick a city instead.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
    );
  }, [update]);

  const pickCity = useCallback((label) => {
    const c = CITIES.find((x) => x.label === label);
    setError('');
    update(c ? { lat: c.lat, lng: c.lng, label: c.label, source: 'city' } : null);
  }, [update]);

  const pickPlace = useCallback((place) => {
    setError('');
    if (place && Number.isFinite(place.lat) && Number.isFinite(place.lng)) update(place);
  }, [update]);

  return { loc, locating, error, locate, pickCity, pickPlace, clear: () => update(null) };
}

export const mapsDirections = (h) =>
  `https://www.google.com/maps/dir/?api=1&destination=${h.latitude},${h.longitude}`;
