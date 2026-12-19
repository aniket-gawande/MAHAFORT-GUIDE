import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  FaTimes,
  FaCrosshairs,
  FaSearch,
  FaExternalLinkAlt,
  FaExclamationTriangle,
  FaShip,
  FaChevronDown,
  FaChevronUp,
  FaSpinner,
  FaMapMarkerAlt,
  FaRoute,
} from 'react-icons/fa';
import { resolveFortDestination } from '../data/fortCoordinates';
import { START_CITIES, haversineKm } from '../recommendations/recommendationEngine';
import './DirectionsModal.css';

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';
const REQUEST_TIMEOUT_MS = 12000;

const formatDistance = (meters) => {
  if (!Number.isFinite(meters)) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(meters >= 10000 ? 1 : 2)} km`;
};

const formatDuration = (seconds) => {
  if (!Number.isFinite(seconds)) return '—';
  const totalMin = Math.max(1, Math.round(seconds / 60));
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs === 0) return `${mins} min`;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
};

const formatStepInstruction = (step) => {
  const type = step?.maneuver?.type || '';
  const modifier = step?.maneuver?.modifier || '';
  const road = step?.name || step?.ref || '';
  const modText = modifier ? modifier.replace(/-/g, ' ') : '';

  if (type === 'depart') return road ? `Start on ${road}` : 'Start driving';
  if (type === 'arrive') return road ? `Arrive at ${road}` : 'Arrive at destination';
  if (type === 'roundabout' || type === 'rotary') {
    return road ? `At roundabout, take exit onto ${road}` : 'Take roundabout exit';
  }
  if (type === 'merge') return road ? `Merge ${modText} onto ${road}`.replace(/\s+/g, ' ') : 'Merge onto road';
  if (type === 'on ramp' || type === 'off ramp') {
    return road ? `Take ramp ${modText} onto ${road}`.replace(/\s+/g, ' ') : 'Take ramp';
  }
  if (type === 'fork') {
    return road ? `Keep ${modText || 'ahead'} onto ${road}` : `Keep ${modText || 'ahead'} at fork`;
  }
  if (type === 'turn' || type === 'end of road') {
    const action = modText ? `Turn ${modText}` : 'Turn';
    return road ? `${action} onto ${road}` : action;
  }
  if (type === 'new name' || type === 'continue') {
    return road ? `Continue onto ${road}` : 'Continue straight';
  }
  return road ? `Proceed onto ${road}` : 'Continue along route';
};

const buildRouteSummary = (route) => {
  const legs = Array.isArray(route?.legs) ? route.legs : [];
  const via = legs.map((l) => l.summary).filter(Boolean).join(' · ');
  return via || 'Primary driving route';
};

const processOsrmRoutes = (rawRoutes) => {
  if (!Array.isArray(rawRoutes) || rawRoutes.length === 0) return [];

  // Deduplicate virtually identical routes returned by OSRM
  const unique = [];
  for (const r of rawRoutes) {
    if (!r?.geometry?.coordinates?.length) continue;
    const distBucket = Math.round((r.distance || 0) / 100);
    const durBucket = Math.round((r.duration || 0) / 60);
    const isDuplicate = unique.some(
      (u) =>
        Math.abs(Math.round((u.distance || 0) / 100) - distBucket) <= 1 &&
        Math.abs(Math.round((u.duration || 0) / 60) - durBucket) <= 1 &&
        Math.abs(u.geometry.coordinates.length - r.geometry.coordinates.length) < 4
    );
    if (!isDuplicate) unique.push(r);
  }

  if (unique.length === 0) return [];

  let shortestIdx = 0;
  let fastestIdx = 0;
  unique.forEach((r, idx) => {
    if ((r.distance ?? Infinity) < (unique[shortestIdx].distance ?? Infinity)) shortestIdx = idx;
    if ((r.duration ?? Infinity) < (unique[fastestIdx].duration ?? Infinity)) fastestIdx = idx;
  });

  let altCounter = 0;
  return unique.map((r, idx) => {
    const badges = [];
    if (idx === fastestIdx) badges.push({ label: 'Fastest', kind: 'fastest' });
    if (idx === shortestIdx) badges.push({ label: 'Shortest', kind: 'shortest' });
    if (badges.length === 0) {
      altCounter += 1;
      badges.push({ label: `Alternate #${altCounter}`, kind: 'alt' });
    }
    const steps = (r.legs || []).flatMap((leg) => leg.steps || []);
    return {
      id: `${idx}-${Math.round(r.distance || 0)}-${Math.round(r.duration || 0)}`,
      distance: r.distance || 0,
      duration: r.duration || 0,
      latLngs: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      summary: buildRouteSummary(r),
      steps,
      badges,
      isFastest: idx === fastestIdx,
    };
  });
};

const createPinIcon = (fill, inner = '#0b0b0c') =>
  L.divIcon({
    className: 'dm-pin-icon',
    html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 38" width="26" height="38"><path d="M13 0C5.82 0 0 5.82 0 13c0 9.75 13 25 13 25s13-15.25 13-25C26 5.82 20.18 0 13 0z" fill="${fill}" stroke="#0b0b0c" stroke-width="1.5"/><circle cx="13" cy="13" r="5" fill="${inner}"/></svg>`,
    iconSize: [26, 38],
    iconAnchor: [13, 38],
    popupAnchor: [0, -34],
  });

const makePopupNode = (title, subtitle) => {
  const wrap = document.createElement('div');
  wrap.style.fontFamily = 'system-ui, -apple-system, sans-serif';
  wrap.style.fontSize = '12px';
  wrap.style.lineHeight = '1.35';
  wrap.style.color = '#111827';
  const strong = document.createElement('strong');
  strong.textContent = title;
  wrap.appendChild(strong);
  if (subtitle) {
    const sub = document.createElement('div');
    sub.textContent = subtitle;
    sub.style.color = '#4b5563';
    sub.style.marginTop = '2px';
    wrap.appendChild(sub);
  }
  return wrap;
};

const CITY_ENTRIES = Object.entries(START_CITIES);

const DirectionsModal = ({ isOpen, onClose, fort }) => {
  const destination = useMemo(() => resolveFortDestination(fort), [fort]);

  const [origin, setOrigin] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  const [routes, setRoutes] = useState([]);
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);
  const [expandedStepsId, setExpandedStepsId] = useState(null);
  const [routingLoading, setRoutingLoading] = useState(false);
  const [routingError, setRoutingError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const closeBtnRef = useRef(null);
  const prevFocusRef = useRef(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const overlayGroupRef = useRef(null);

  // Focus restore, body scroll lock, and Escape-to-close
  useEffect(() => {
    if (!isOpen) return undefined;
    prevFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (prevFocusRef.current && typeof prevFocusRef.current.focus === 'function') {
        prevFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  // Initialize & teardown Leaflet map while modal is open
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return undefined;

    const initialCenter = destination?.coords || [18.5204, 73.8567];
    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: destination ? 11 : 7,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      className: 'dm-map-tiles',
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    overlayGroupRef.current = overlayGroup;

    const refreshSize = () => map.invalidateSize();
    const rafId = window.requestAnimationFrame(refreshSize);
    const timerId = window.setTimeout(refreshSize, 180);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => map.invalidateSize());
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      if (resizeObserver) resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      overlayGroupRef.current = null;
    };
  }, [isOpen, destination]);

  // Fetch driving routes from OSRM whenever origin or destination changes
  useEffect(() => {
    if (!isOpen || !origin || !destination) return undefined;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const [origLat, origLng] = origin.coords;
    const [destLat, destLng] = destination.coords;
    const url = `${OSRM_BASE}/${origLng},${origLat};${destLng},${destLat}?alternatives=true&overview=full&geometries=geojson&steps=true`;

    setRoutingLoading(true);
    setRoutingError('');
    setRoutes([]);
    setExpandedStepsId(null);

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Routing service responded with ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data?.code !== 'Ok') {
          throw new Error(data?.message || 'No drivable route found between these points.');
        }
        const processed = processOsrmRoutes(data.routes);
        if (processed.length === 0) {
          throw new Error('No drivable route found between these points.');
        }
        const defaultIdx = Math.max(0, processed.findIndex((r) => r.isFastest));
        setRoutes(processed);
        setSelectedRouteIdx(defaultIdx);
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          setRoutingError('Route lookup timed out. Check your connection or open in Google Maps.');
        } else {
          setRoutingError(err.message || 'Unable to load driving routes right now.');
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        setRoutingLoading(false);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [isOpen, origin, destination, retryTick]);

  // Draw markers, water leg, alternate routes, and selected route on the map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = overlayGroupRef.current;
    if (!isOpen || !map || !group) return;

    group.clearLayers();
    const fitCoords = [];

    if (destination) {
      const destMarker = L.marker(destination.coords, { icon: createPinIcon('#FF9933', '#0b0b0c') })
        .bindPopup(
          makePopupNode(
            destination.label,
            destination.isJetty
              ? 'Road arrival / boat departure jetty'
              : destination.isApproximate
                ? 'Approximate district center'
                : 'Driving destination'
          )
        )
        .addTo(group);
      fitCoords.push(destination.coords);

      if (destination.isJetty && destination.fortCoords) {
        L.polyline([destination.coords, destination.fortCoords], {
          color: '#38bdf8',
          weight: 4,
          opacity: 0.9,
          dashArray: '6 8',
        }).addTo(group);

        L.marker(destination.fortCoords, { icon: createPinIcon('#38bdf8', '#0b0b0c') })
          .bindPopup(makePopupNode(fort?.name || 'Island Fort', 'Boat ferry leg from jetty'))
          .addTo(group);
        fitCoords.push(destination.fortCoords);
      }

      if (!origin && routes.length === 0) {
        destMarker.openPopup();
      }
    }

    if (origin) {
      L.marker(origin.coords, { icon: createPinIcon('#10b981', '#0b0b0c') })
        .bindPopup(makePopupNode('Start', origin.label))
        .addTo(group);
      fitCoords.push(origin.coords);
    }

    if (routes.length > 0) {
      // Unselected alternates underneath (clickable)
      routes.forEach((route, idx) => {
        if (idx === selectedRouteIdx) return;
        const altLine = L.polyline(route.latLngs, {
          color: '#64748b',
          weight: 5,
          opacity: 0.75,
          dashArray: '8 8',
        })
          .bindTooltip(`${route.badges.map((b) => b.label).join(' / ')} · ${formatDuration(route.duration)} · ${formatDistance(route.distance)}`, {
            sticky: true,
          })
          .on('click', () => setSelectedRouteIdx(idx))
          .addTo(group);
        altLine.bringToBack();
      });

      // Selected route on top with gold outer glow
      const selected = routes[selectedRouteIdx];
      if (selected) {
        L.polyline(selected.latLngs, {
          color: '#FFD700',
          weight: 10,
          opacity: 0.32,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(group);

        const mainLine = L.polyline(selected.latLngs, {
          color: '#FF9933',
          weight: 5,
          opacity: 0.96,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(group);

        const bounds = mainLine.getBounds();
        if (destination?.isJetty && destination.fortCoords) {
          bounds.extend(destination.fortCoords);
        }
        map.fitBounds(bounds, { padding: [38, 38], maxZoom: 15 });
        return;
      }
    } else if (origin && destination && routingError) {
      // Dashed straight-line fallback proxy when OSRM fails
      L.polyline([origin.coords, destination.coords], {
        color: '#f87171',
        weight: 3,
        opacity: 0.8,
        dashArray: '7 9',
      }).addTo(group);
    }

    if (fitCoords.length >= 2) {
      map.fitBounds(L.latLngBounds(fitCoords), { padding: [46, 46], maxZoom: 14 });
    } else if (fitCoords.length === 1) {
      map.setView(fitCoords[0], 11);
    }
  }, [isOpen, destination, fort, origin, routes, selectedRouteIdx, routingError]);

  const handleUseMyLocation = useCallback(() => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser. Pick a city or search below.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({
          coords: [position.coords.latitude, position.coords.longitude],
          label: 'Your current location',
          source: 'gps',
        });
        setSearchResults([]);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === 1) {
          setLocationError('Location permission denied. Pick a starting city or search a place below.');
        } else if (err.code === 3) {
          setLocationError('Location request timed out. Try again or pick a starting city below.');
        } else {
          setLocationError('Could not determine your location. Pick a starting city or search below.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  const handleSelectCity = useCallback((cityName, coords) => {
    setLocationError('');
    setSearchError('');
    setSearchResults([]);
    setOrigin({ coords: [...coords], label: cityName, source: 'city' });
  }, []);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchError('Enter at least 2 characters to search.');
      return;
    }
    setSearching(true);
    setSearchError('');
    setSearchResults([]);
    try {
      const res = await fetch(
        `${NOMINATIM_BASE}?format=json&limit=4&countrycodes=in&q=${encodeURIComponent(q)}`
      );
      if (!res.ok) throw new Error('Search service unavailable.');
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        setSearchError('No matching places found in India.');
      } else {
        setSearchResults(data);
      }
    } catch {
      setSearchError('Could not search places right now. Try a preset city above.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSearchResult = (item) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const shortLabel = String(item.display_name || 'Selected place')
      .split(',')
      .slice(0, 2)
      .join(', ');
    setLocationError('');
    setSearchError('');
    setSearchResults([]);
    setOrigin({ coords: [lat, lng], label: shortLabel, source: 'search' });
  };

  const googleMapsUrl = useMemo(() => {
    if (!destination) return '#';
    const [destLat, destLng] = destination.coords;
    if (origin) {
      const [origLat, origLng] = origin.coords;
      return `https://www.google.com/maps/dir/?api=1&origin=${origLat},${origLng}&destination=${destLat},${destLng}&travelmode=driving`;
    }
    return `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}&travelmode=driving`;
  }, [origin, destination]);

  const straightLineKm = useMemo(() => {
    if (!origin || !destination) return null;
    return haversineKm(origin.coords, destination.coords);
  }, [origin, destination]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="dm-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="dm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="directions-modal-title"
      >
        {/* Header */}
        <header className="dm-header">
          <div className="dm-title-group">
            <div className="dm-eyebrow">Interactive Directions</div>
            <h2 id="directions-modal-title" className="dm-title">
              {fort?.name || 'Fort Directions'}
            </h2>
          </div>
          <div className="dm-header-actions">
            {destination && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="dm-gmaps-link"
              >
                <FaExternalLinkAlt size={12} />
                <span className="dm-gmaps-label">Open in Google Maps</span>
              </a>
            )}
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="dm-close-btn"
              aria-label="Close directions modal"
            >
              <FaTimes size={18} />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="dm-body">
          {/* Sidebar */}
          <div className="dm-sidebar">
            {!destination && (
              <div className="dm-notice dm-notice-red">
                <FaExclamationTriangle style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Coordinates for this fort are not available yet.</span>
              </div>
            )}

            {destination?.isApproximate && (
              <div className="dm-notice dm-notice-amber">
                <FaExclamationTriangle style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Exact coordinates are unavailable — routing to the approximate{' '}
                  <strong>{fort?.location?.district}</strong> district center. Verify final road
                  turns locally.
                </span>
              </div>
            )}

            {destination?.isJetty && (
              <div className="dm-notice dm-notice-sky">
                <FaShip style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{destination.jettyNote}</span>
              </div>
            )}

            {/* Start point selector */}
            <section className="dm-section" aria-label="Starting location">
              <div className="dm-section-label">
                <span>1. Starting Location</span>
                <FaRoute size={11} />
              </div>

              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating || !destination}
                className="dm-locate-btn"
              >
                {locating ? (
                  <>
                    <FaSpinner className="dm-spinner" /> Detecting location…
                  </>
                ) : (
                  <>
                    <FaCrosshairs /> Use My Location
                  </>
                )}
              </button>

              {locationError && (
                <div className="dm-notice dm-notice-amber" style={{ marginTop: 10 }}>
                  <FaExclamationTriangle style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{locationError}</span>
                </div>
              )}

              <div className="dm-cities" role="group" aria-label="Quick start cities">
                {CITY_ENTRIES.map(([city, coords]) => {
                  const isActive = origin?.source === 'city' && origin?.label === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => handleSelectCity(city, coords)}
                      className={`dm-city-pill ${isActive ? 'active' : ''}`}
                    >
                      {city === 'Chhatrapati Sambhajinagar' ? 'C. Sambhajinagar' : city}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSearchSubmit} className="dm-search-form">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search town, station, or area…"
                  className="dm-search-input"
                  aria-label="Search starting place"
                />
                <button
                  type="submit"
                  disabled={searching}
                  className="dm-search-btn"
                  aria-label="Search place"
                >
                  {searching ? <FaSpinner className="dm-spinner" /> : <FaSearch />}
                </button>
              </form>

              {searchError && (
                <p style={{ margin: '8px 0 0', fontSize: 12, color: '#fca5a5' }}>{searchError}</p>
              )}

              {searchResults.length > 0 && (
                <div className="dm-search-results">
                  {searchResults.map((item) => (
                    <button
                      key={item.place_id}
                      type="button"
                      className="dm-search-result"
                      onClick={() => handleSelectSearchResult(item)}
                    >
                      {item.display_name}
                    </button>
                  ))}
                </div>
              )}

              {origin && (
                <div className="dm-origin-summary">
                  <FaMapMarkerAlt style={{ flexShrink: 0 }} />
                  <span>From: {origin.label}</span>
                </div>
              )}
            </section>

            {/* Routes list */}
            {origin && destination && (
              <section className="dm-section" aria-label="Driving routes">
                <div className="dm-section-label">
                  <span>2. Driving Routes</span>
                  <span>{routes.length > 0 ? `${routes.length} found` : ''}</span>
                </div>

                {routingLoading && (
                  <div className="dm-loading">
                    <FaSpinner className="dm-spinner" />
                    <span>Finding shortest &amp; alternate routes…</span>
                  </div>
                )}

                {!routingLoading && routingError && (
                  <div className="dm-fallback-card">
                    <div>{routingError}</div>
                    {straightLineKm != null && (
                      <div style={{ marginTop: 8, color: '#fde68a' }}>
                        Straight-line distance: <strong>~{straightLineKm} km</strong> (air proxy;
                        actual road distance is typically longer).
                      </div>
                    )}
                    <button
                      type="button"
                      className="dm-retry-btn"
                      onClick={() => setRetryTick((t) => t + 1)}
                    >
                      Retry Route Lookup
                    </button>
                  </div>
                )}

                {!routingLoading && !routingError && routes.length > 0 && (
                  <div className="dm-routes-list">
                    {routes.map((route, idx) => {
                      const isSelected = idx === selectedRouteIdx;
                      const stepsOpen = expandedStepsId === route.id;
                      return (
                        <div key={route.id}>
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedRouteIdx(idx)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedRouteIdx(idx);
                              }
                            }}
                            className={`dm-route-card ${isSelected ? 'selected' : ''}`}
                            aria-pressed={isSelected}
                          >
                            <div className="dm-route-badges">
                              {route.badges.map((b) => (
                                <span
                                  key={b.label}
                                  className={`dm-badge dm-badge-${b.kind}`}
                                >
                                  {b.label}
                                </span>
                              ))}
                            </div>
                            <div className="dm-route-metrics">
                              <span className="dm-route-duration">
                                {formatDuration(route.duration)}
                              </span>
                              <span className="dm-route-distance">
                                {formatDistance(route.distance)}
                              </span>
                            </div>
                            <div className="dm-route-via">Via {route.summary}</div>
                          </div>

                          {isSelected && route.steps.length > 0 && (
                            <>
                              <button
                                type="button"
                                className="dm-steps-toggle"
                                onClick={() => setExpandedStepsId(stepsOpen ? null : route.id)}
                                aria-expanded={stepsOpen}
                              >
                                <span>Turn-by-turn steps ({route.steps.length})</span>
                                {stepsOpen ? <FaChevronUp size={11} /> : <FaChevronDown size={11} />}
                              </button>
                              {stepsOpen && (
                                <ol className="dm-steps-list">
                                  {route.steps.map((step, sIdx) => (
                                    <li key={`${route.id}-step-${sIdx}`} className="dm-step-item">
                                      <span className="dm-step-text">
                                        {sIdx + 1}. {formatStepInstruction(step)}
                                      </span>
                                      <span className="dm-step-dist">
                                        {formatDistance(step.distance)}
                                      </span>
                                    </li>
                                  ))}
                                </ol>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {!origin && destination && (
              <div className="dm-section" style={{ color: '#9ca3af', fontSize: 12, lineHeight: 1.5 }}>
                Choose <strong style={{ color: '#e5e7eb' }}>Use My Location</strong>, pick a
                Maharashtra city, or search your starting point to compare the fastest, shortest,
                and alternate driving routes to{' '}
                <strong style={{ color: '#ff9933' }}>{destination.label}</strong>.
              </div>
            )}

            <p className="dm-disclaimer">
              Driving access only — routes lead to the fort approach road, base village, or
              departure jetty, not on-foot trekking trails. Powered by OpenStreetMap &amp; OSRM.
            </p>
          </div>

          {/* Map pane */}
          <div className="dm-map-pane">
            <div ref={mapContainerRef} className="dm-map-canvas" />
            <div className="dm-map-legend" aria-hidden="true">
              <span className="dm-legend-item">
                <span className="dm-legend-line" style={{ background: '#FF9933' }} /> Selected
              </span>
              <span className="dm-legend-item">
                <span
                  className="dm-legend-line"
                  style={{ borderTop: '2px dashed #94a3b8', height: 0 }}
                />{' '}
                Alternate
              </span>
              {destination?.isJetty && (
                <span className="dm-legend-item">
                  <span
                    className="dm-legend-line"
                    style={{ borderTop: '2px dashed #38bdf8', height: 0 }}
                  />{' '}
                  Boat leg
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default DirectionsModal;
