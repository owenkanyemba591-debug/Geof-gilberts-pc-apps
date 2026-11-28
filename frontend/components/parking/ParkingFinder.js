'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowDownUp,
  ArrowRight,
  BatteryCharging,
  Car,
  Check,
  ChevronDown,
  Clock3,
  Heart,
  Info,
  Layers3,
  LocateFixed,
  MapPin,
  MapPinned,
  Navigation,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  X,
} from 'lucide-react';
import { distanceInKm, parseParkingFacilities } from '../../lib/parkingData.mjs';

const DEFAULT_CENTER = { lat: -1.2864, lng: 36.8172 };
const DEFAULT_PLACE = 'Nairobi CBD, Kenya';

const DEMO_SPOTS = [
  {
    id: 'demo-1',
    name: 'Example CBD car park',
    lat: -1.2839,
    lng: 36.8196,
    fee: 'Example rate · KES 180/hr',
    capacity: 42,
    covered: true,
    evCharging: false,
    accessible: true,
    open24Hours: false,
    parkingType: 'multi-storey',
    demo: true,
  },
  {
    id: 'demo-2',
    name: 'Example city garage',
    lat: -1.2903,
    lng: 36.8227,
    fee: 'Example rate · KES 120/hr',
    capacity: 28,
    covered: false,
    evCharging: true,
    accessible: false,
    open24Hours: true,
    parkingType: 'surface',
    demo: true,
  },
  {
    id: 'demo-3',
    name: 'Example secure parking',
    lat: -1.2794,
    lng: 36.8135,
    fee: 'Example rate · KES 150/hr',
    capacity: 65,
    covered: true,
    evCharging: true,
    accessible: true,
    open24Hours: true,
    parkingType: 'underground',
    demo: true,
  },
  {
    id: 'demo-4',
    name: 'Example riverside lot',
    lat: -1.2942,
    lng: 36.8126,
    fee: 'Example rate · KES 90/hr',
    capacity: 19,
    covered: false,
    evCharging: false,
    accessible: false,
    open24Hours: false,
    parkingType: 'surface',
    demo: true,
  },
];

const FILTERS = [
  { id: 'all', label: 'All spots', Icon: SlidersHorizontal },
  { id: 'covered', label: 'Covered', Icon: ShieldCheck },
  { id: 'evCharging', label: 'EV charging', Icon: BatteryCharging },
  { id: 'accessible', label: 'Accessible', Icon: Accessibility },
];

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);

  if (!document.getElementById('leaflet-css')) {
    const stylesheet = document.createElement('link');
    stylesheet.id = 'leaflet-css';
    stylesheet.rel = 'stylesheet';
    stylesheet.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(stylesheet);
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error('The map library could not be loaded.'));
    document.body.appendChild(script);
  });
}

function formatDistance(kilometers) {
  if (kilometers < 1) return `${Math.max(50, Math.round(kilometers * 1000 / 50) * 50)} m`;
  return `${kilometers.toFixed(1)} km`;
}

function getParkingQuery(center) {
  return `[out:json][timeout:20];(node["amenity"="parking"](around:3500,${center.lat},${center.lng});way["amenity"="parking"](around:3500,${center.lat},${center.lng});relation["amenity"="parking"](around:3500,${center.lat},${center.lng}););out center;`;
}

function describeSteps(steps) {
  if (!steps.length) return 'Follow the highlighted route to your selected car park.';

  return steps.slice(0, 4).map((step) => {
    const maneuver = step.maneuver || {};
    const direction = maneuver.modifier ? ` ${maneuver.modifier}` : '';
    const road = step.name ? ` onto ${step.name}` : '';
    if (maneuver.type === 'depart') return `Start by heading${direction}${road}`;
    if (maneuver.type === 'arrive') return 'You have arrived at your parking destination';
    return `Then ${maneuver.type || 'continue'}${direction}${road}`;
  }).join('. ');
}

export default function ParkingFinder() {
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [placeLabel, setPlaceLabel] = useState(DEFAULT_PLACE);
  const [query, setQuery] = useState('');
  const [spots, setSpots] = useState(DEMO_SPOTS);
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [filter, setFilter] = useState('all');
  const [savedSpots, setSavedSpots] = useState([]);
  const [savedReady, setSavedReady] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortByClosest, setSortByClosest] = useState(true);
  const [isSatellite, setIsSatellite] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isRouting, setIsRouting] = useState(false);
  const [dataSource, setDataSource] = useState('demo');
  const [dataMessage, setDataMessage] = useState('');
  const [searchError, setSearchError] = useState('');
  const [routeError, setRouteError] = useState('');
  const [routeSummary, setRouteSummary] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerLayerRef = useRef(null);
  const baseLayerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const requestIdRef = useRef(0);

  const findNearbyParking = useCallback(async (coordinates, initial = false) => {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setSpots([]);
    setDataMessage('');
    setRouteSummary(null);
    setRouteError('');

    try {
      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams({ data: getParkingQuery(coordinates) }),
      });
      if (!response.ok) throw new Error('Parking lookup is temporarily unavailable.');
      const result = await response.json();
      if (requestId !== requestIdRef.current) return;

      const facilities = parseParkingFacilities(result.elements || []).slice(0, 50);
      setSpots(facilities);
      setDataSource('community');
      if (!facilities.length) {
        setDataMessage('No mapped parking facilities found nearby. Try another area or zoom out.');
      }
    } catch {
      if (requestId !== requestIdRef.current) return;
      if (initial) {
        setSpots(DEMO_SPOTS);
        setDataSource('demo');
        setDataMessage('Parking data is offline. Showing illustrative sample locations only.');
      } else {
        setSpots([]);
        setDataSource('offline');
        setDataMessage('Could not reach the community parking directory. Please try again.');
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadLeaflet().then((L) => {
      if (cancelled || !mapContainerRef.current) return;
      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
        scrollWheelZoom: true,
      }).setView([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], 15);
      L.control.zoom({ position: 'topright' }).addTo(map);
      mapInstanceRef.current = map;
      markerLayerRef.current = L.layerGroup().addTo(map);
      setMapReady(true);
    }).catch(() => {
      if (!cancelled) setMapError('Map tiles could not be loaded. Check your connection and refresh.');
    });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    const L = window.L;
    if (baseLayerRef.current) baseLayerRef.current.remove();

    const tileUrl = isSatellite
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const attribution = isSatellite
      ? 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
      : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
    baseLayerRef.current = L.tileLayer(tileUrl, { attribution, maxZoom: 19 }).addTo(mapInstanceRef.current);
  }, [isSatellite, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    mapInstanceRef.current.setView([center.lat, center.lng], 15, { animate: true });
  }, [center, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    if (routeLayerRef.current) routeLayerRef.current.remove();
    routeLayerRef.current = null;
    if (!routeSummary?.coordinates?.length) return;

    routeLayerRef.current = window.L.polyline(routeSummary.coordinates, {
      color: '#287f59',
      weight: 5,
      opacity: 0.88,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(mapInstanceRef.current);
    mapInstanceRef.current.fitBounds(routeLayerRef.current.getBounds(), { padding: [64, 64] });
  }, [mapReady, routeSummary]);

  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem('parkwise-saved-spots') || '[]');
      if (Array.isArray(stored)) setSavedSpots(stored.filter((spot) => spot && typeof spot === 'object' && spot.id));
    } catch {
      setSavedSpots([]);
    }
    setSavedReady(true);
    findNearbyParking(DEFAULT_CENTER, true);
  }, [findNearbyParking]);

  useEffect(() => {
    if (!savedReady) return;
    try {
      window.localStorage.setItem('parkwise-saved-spots', JSON.stringify(savedSpots));
    } catch {
      // Keep saved places available for this session if browser storage is disabled.
    }
  }, [savedReady, savedSpots]);

  const savedIds = savedSpots.map((spot) => spot.id);
  const visibleSpots = useMemo(() => {
    const sourceSpots = savedOnly ? savedSpots : spots;
    const filtered = sourceSpots.filter((spot) => {
      if (filter !== 'all' && !spot[filter]) return false;
      return true;
    });
    return filtered.sort((first, second) => {
      const firstDistance = distanceInKm(center, first);
      const secondDistance = distanceInKm(center, second);
      return sortByClosest ? firstDistance - secondDistance : first.name.localeCompare(second.name);
    });
  }, [center, filter, savedOnly, savedSpots, sortByClosest, spots]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markerLayerRef.current) return;
    const L = window.L;
    markerLayerRef.current.clearLayers();

    visibleSpots.forEach((spot) => {
      const icon = L.divIcon({
        className: 'parking-map-icon',
        html: `<span class="parking-pin${selectedSpot?.id === spot.id ? ' parking-pin-selected' : ''}"><span></span></span>`,
        iconSize: [36, 44],
        iconAnchor: [18, 38],
      });
      L.marker([spot.lat, spot.lng], { icon })
        .addTo(markerLayerRef.current)
        .on('click', () => setSelectedSpot(spot));
    });

    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 3,
        fillColor: '#4388f5',
        fillOpacity: 1,
      }).addTo(markerLayerRef.current);
    }
  }, [mapReady, visibleSpots, selectedSpot, userLocation]);

  const selectSpot = (spot) => {
    setSelectedSpot(spot);
    if (mapInstanceRef.current) mapInstanceRef.current.flyTo([spot.lat, spot.lng], 17, { duration: 0.7 });
  };

  const loadLocation = (coordinates, label, actualLocation = false) => {
    setCenter(coordinates);
    setPlaceLabel(label);
    setSelectedSpot(null);
    setRouteSummary(null);
    setSearchError('');
    if (actualLocation) setUserLocation(coordinates);
    findNearbyParking(coordinates, false);
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    const searchText = query.trim();
    if (!searchText) return;
    setIsSearching(true);
    setSearchError('');

    try {
      const params = new URLSearchParams({ format: 'jsonv2', limit: '1', q: searchText });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
      if (!response.ok) throw new Error('Location search is temporarily unavailable.');
      const results = await response.json();
      if (!results.length) throw new Error('No matching place found. Try a nearby street or city.');
      const result = results[0];
      const coordinates = { lat: Number(result.lat), lng: Number(result.lon) };
      const label = result.display_name.split(',').slice(0, 2).join(',');
      setQuery('');
      loadLocation(coordinates, label);
    } catch (error) {
      setSearchError(error.message || 'Could not search that place. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setSearchError('Location access is not available in this browser.');
      return;
    }
    setIsLocating(true);
    setSearchError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const coordinates = { lat: coords.latitude, lng: coords.longitude };
        setIsLocating(false);
        loadLocation(coordinates, 'Your current location', true);
      },
      () => {
        setIsLocating(false);
        setSearchError('Location permission was denied. You can still search for a place.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const toggleSaved = (spot) => {
    setSavedSpots((current) => {
      return current.some((savedSpot) => savedSpot.id === spot.id)
        ? current.filter((savedSpot) => savedSpot.id !== spot.id)
        : [...current, spot];
    });
  };

  const handleDirections = async (spot) => {
    const origin = userLocation || center;
    setSelectedSpot(spot);
    setIsRouting(true);
    setRouteError('');
    setRouteSummary(null);
    if (mapInstanceRef.current) mapInstanceRef.current.flyTo([spot.lat, spot.lng], 15);

    try {
      const routeUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${spot.lng},${spot.lat}?overview=full&geometries=geojson&steps=true`;
      const response = await fetch(routeUrl);
      if (!response.ok) throw new Error('Driving directions are unavailable right now.');
      const result = await response.json();
      const route = result.routes?.[0];
      if (!route) throw new Error('No driving route was found for this destination.');

      const steps = route.legs?.[0]?.steps || [];
      const distance = route.distance / 1000;
      const minutes = Math.max(1, Math.round(route.duration / 60));
      const originLabel = userLocation ? 'your current location' : placeLabel;
      const narration = `The drive from ${originLabel} is about ${distance.toFixed(1)} kilometers and ${minutes} minutes to ${spot.name}. ${describeSteps(steps)}. Check road signs and local restrictions as you arrive.`;
      setRouteSummary({
        distance,
        minutes,
        narration,
        coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      });
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(narration));
      }
    } catch (error) {
      setRouteError(error.message || 'Could not load directions. Try another parking facility.');
    } finally {
      setIsRouting(false);
    }
  };

  const speakRoute = () => {
    if (!routeSummary || !('speechSynthesis' in window)) {
      setRouteError('Spoken directions are not supported by this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(routeSummary.narration));
  };

  return (
    <main className="parking-app">
      <header className="parking-header">
        <a className="brand-lockup" href="/" aria-label="Parkwise home">
          <span className="brand-mark"><MapPinned size={21} strokeWidth={2.2} /></span>
          <span>parkwise<span className="brand-period">.</span></span>
        </a>
        <nav className="header-nav" aria-label="Main navigation">
          <a className="nav-link nav-link-active" href="#finder">Find parking</a>
          <button className={`nav-link ${savedOnly ? 'nav-link-active' : ''}`} onClick={() => setSavedOnly((current) => !current)}>
            Saved <span className="saved-count">{savedIds.length}</span>
          </button>
        </nav>
        <div className="header-right">
          <span className="beta-label"><span className="online-dot" /> PARKING INTEL · BETA</span>
          <button className="profile-chip" aria-label="Guest profile">G</button>
        </div>
      </header>

      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEXT SPOT, SORTED</div>
          <h1>Park smarter.<br className="mobile-break" /> Get there <span>easier.</span></h1>
          <p>Find parking nearby and spend less time circling the block.</p>
        </div>
        <div className="trust-note"><Info size={17} /> Location shared with map providers</div>
      </section>

      <section className="finder-shell" id="finder" aria-label="Nearby parking finder">
        <aside className="results-panel">
          <div className="panel-topline">
            <div className="panel-heading">
              <span className="panel-icon"><MapPin size={17} /></span>
              <span>WHERE TO?</span>
            </div>
            <button className="locate-button" onClick={handleLocateMe} disabled={isLocating}>
              <LocateFixed size={15} /> {isLocating ? 'Locating…' : 'Use my location'}
            </button>
          </div>

          <form className="place-search" onSubmit={handleSearch}>
            <Search size={19} className="search-icon" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a street, place or city"
              aria-label="Search for a place"
            />
            {query && <button className="clear-search" type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={16} /></button>}
            <button className="submit-search" type="submit" disabled={isSearching || !query.trim()} aria-label="Search">
              {isSearching ? <span className="mini-spinner" /> : <ArrowRight size={18} />}
            </button>
          </form>
          {searchError && <p className="inline-error" role="alert">{searchError}</p>}

          <div className="nearby-location"><span className="location-pulse" /> Searching around <strong>{placeLabel}</strong></div>

          <div className="results-header">
            <div>
              <h2>Nearby parking</h2>
              <p>{isLoading ? 'Looking for listed facilities…' : `${visibleSpots.length} ${visibleSpots.length === 1 ? 'place' : 'places'} to explore`}</p>
            </div>
            <button className="sort-button" onClick={() => setSortByClosest((current) => !current)} aria-label="Change result sorting">
              <ArrowDownUp size={15} /> {sortByClosest ? 'Closest' : 'Name'} <ChevronDown size={14} />
            </button>
          </div>

          <div className="filter-row" role="group" aria-label="Filter parking features">
            {FILTERS.map(({ id, label, Icon }) => (
              <button key={id} className={`filter-chip ${filter === id ? 'filter-chip-active' : ''}`} onClick={() => setFilter(id)}>
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          <div className="spot-list" aria-live="polite">
            {isLoading && visibleSpots.length === 0 && (
              <div className="loading-state"><span className="loading-spinner" /><span>Finding parking around you</span></div>
            )}
            {!isLoading && visibleSpots.map((spot, index) => {
              const isSelected = selectedSpot?.id === spot.id;
              const isSaved = savedIds.includes(spot.id);
              const distance = distanceInKm(center, spot);
              return (
                <article key={spot.id} className={`spot-card ${isSelected ? 'spot-card-selected' : ''}`}>
                  <div className="spot-card-head">
                    <span className={`spot-number ${isSelected ? 'spot-number-selected' : ''}`}>{String(index + 1).padStart(2, '0')}</span>
                    <div className="spot-name-wrap">
                      <button className="spot-name" onClick={() => selectSpot(spot)}>{spot.name}</button>
                      <span className="spot-distance"><MapPin size={12} /> {formatDistance(distance)} from search area</span>
                    </div>
                    <button className={`save-button ${isSaved ? 'save-button-active' : ''}`} onClick={() => toggleSaved(spot)} aria-label={isSaved ? 'Remove saved parking place' : 'Save parking place'}>
                      <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="spot-detail-row">
                    <span className={`fee-label ${spot.fee === 'Free' ? 'fee-free' : ''}`}>{spot.fee}</span>
                    {spot.capacity && <span className="detail-divider" />}
                    {spot.capacity && <span className="spot-capacity"><Car size={14} /> {spot.capacity} capacity</span>}
                    {spot.open24Hours && <span className="open-label"><Clock3 size={12} /> 24/7</span>}
                  </div>

                  <div className="spot-card-bottom">
                    <div className="feature-pills">
                      {spot.covered && <span className="feature-pill"><ShieldCheck size={12} /> Covered</span>}
                      {spot.evCharging && <span className="feature-pill"><BatteryCharging size={12} /> EV</span>}
                      {spot.accessible && <span className="feature-pill"><Accessibility size={12} /> Accessible</span>}
                      {spot.demo && <span className="demo-pill">DEMO</span>}
                    </div>
                    <button className="route-button" onClick={() => handleDirections(spot)} disabled={isRouting}>
                      <Navigation size={14} /> {isRouting && isSelected ? 'Routing…' : 'Route'}
                    </button>
                  </div>
                </article>
              );
            })}

            {!isLoading && visibleSpots.length === 0 && (
              <div className="empty-state">
                <span className="empty-state-icon"><MapPin size={21} /></span>
                <strong>{savedOnly ? 'No saved places here' : 'No matches just yet'}</strong>
                <p>{savedOnly ? 'Save a parking place with the heart icon to see it here.' : 'Try another feature filter, or search a nearby area.'}</p>
                {savedOnly && <button onClick={() => setSavedOnly(false)}>Show all nearby</button>}
              </div>
            )}
          </div>

          {(dataMessage || routeError) && (
            <div className="data-notice" role="status">
              <Info size={15} />
              <span>{routeError || dataMessage}</span>
              {routeError && <button onClick={() => setRouteError('')} aria-label="Dismiss message"><X size={14} /></button>}
            </div>
          )}

          {routeSummary && (
            <div className="route-summary" role="status">
              <div className="route-summary-icon"><Navigation size={16} /></div>
              <div className="route-summary-copy">
                <strong>{routeSummary.distance.toFixed(1)} km <span>·</span> about {routeSummary.minutes} min</strong>
                <span>Driving route ready · spoken steps when supported</span>
              </div>
              <button onClick={speakRoute} aria-label="Read directions aloud"><Volume2 size={17} /></button>
            </div>
          )}

          <div className="availability-note"><Info size={15} /><span>Listed facilities are not live vacancy data. Confirm availability and rates with the operator.</span></div>
        </aside>

        <section className="map-panel" aria-label="Parking map">
          <div className="map-top-overlay">
            <div className="map-place-pill"><span className="map-place-dot" /><span>{placeLabel}</span><span className="map-place-divider" />{isLoading ? 'Updating…' : dataSource === 'community' ? 'Nearby facilities' : 'Sample view'}</div>
            <div className="map-layer-toggle" aria-label="Map layer">
              <button className={!isSatellite ? 'layer-active' : ''} onClick={() => setIsSatellite(false)}><Layers3 size={14} /> Map</button>
              <button className={isSatellite ? 'layer-active' : ''} onClick={() => setIsSatellite(true)}>Satellite</button>
            </div>
          </div>

          <div className="map-canvas" ref={mapContainerRef} />
          {mapError && <div className="map-error"><MapPinned size={24} /><strong>Map unavailable</strong><span>{mapError}</span></div>}
          {!mapReady && !mapError && <div className="map-loading"><span className="loading-spinner" /><span>Loading map</span></div>}

          <div className="map-legend"><span className="legend-pin"><span /></span><span>Parking facility</span><span className="legend-user" /><span>Your location</span></div>

          {routeSummary && <div className="route-map-banner"><span className="route-map-icon"><Check size={14} /></span><span><strong>Route mapped</strong><small>{routeSummary.distance.toFixed(1)} km · {routeSummary.minutes} min drive</small></span><button onClick={() => setRouteSummary(null)} aria-label="Clear route"><X size={16} /></button></div>}

          <div className="map-bottom-note"><span className="map-live-dot" /> {dataSource === 'community' ? 'Community listings' : 'Illustrative sample'} <span>·</span> {isSatellite ? 'Satellite imagery · dates vary' : 'Street map'}</div>
        </section>
      </section>

      <footer className="parking-footer">
        <div><span className="footer-brand">parkwise<span className="brand-period">.</span></span><span>Less circling, more arriving.</span></div>
        <p>Map imagery © Esri / OpenStreetMap contributors · Parking data from OpenStreetMap community listings · Occupancy is not real-time.</p>
      </footer>
    </main>
  );
}