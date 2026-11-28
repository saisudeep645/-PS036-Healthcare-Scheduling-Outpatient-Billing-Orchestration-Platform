import Icon from './icons';
import { CITIES, searchLocations } from '../services/location';
import { useEffect, useState } from 'react';

/** "Use my location" + city fallback. State lives in usePatientLocation(), passed in as `geo`. */
export default function LocationBar({ geo, compact = false }) {
  const { loc, locating, error, locate, pickCity, clear } = geo;
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    if (query.trim().length < 2) {
      setPlaces([]);
      setSearchError('');
      return undefined;
    }
    const timer = setTimeout(() => {
      setSearching(true);
      searchLocations(query)
        .then(setPlaces)
        .catch((e) => { setPlaces([]); setSearchError(e.message); })
        .finally(() => setSearching(false));
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const choosePlace = (place) => {
    geo.pickPlace(place);
    setQuery('');
    setPlaces([]);
    setSearchError('');
  };

  return (
    <div className={`locbar ${compact ? 'compact' : ''}`}>
      <button type="button" className="btn small" onClick={locate} disabled={locating}>
        <Icon name="locate" size={15} /> {locating ? 'Detecting…' : 'Use my location'}
      </button>
      <div className="location-search">
        <Icon name="search" size={14} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any city or country"
          aria-label="Search any city or country"
        />
        {searching && <span className="location-search-state">Searching…</span>}
        {places.length > 0 && (
          <div className="location-results">
            {places.map((place) => (
              <button type="button" key={`${place.lat}-${place.lng}`} onClick={() => choosePlace(place)}>
                <Icon name="pin" size={14} />
                <span>{place.shortLabel || place.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <select aria-label="Choose a city" value={loc?.source === 'city' ? loc.label : ''} onChange={(e) => pickCity(e.target.value)}>
        <option value="">{loc?.source === 'gps' ? 'GPS location' : 'Choose city…'}</option>
        {CITIES.map((c) => <option key={c.label} value={c.label}>{c.label}</option>)}
      </select>
      {loc && (
        <span className="loc-now">
          <Icon name="pin" size={14} /> {loc.label}
          <button type="button" className="link-btn" onClick={clear} aria-label="Clear location">clear</button>
        </span>
      )}
      {(error || searchError) && <span className="loc-err">{error || searchError}</span>}
    </div>
  );
}
