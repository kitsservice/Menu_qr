import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';

const DEFAULT_CENTER = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;
const PICKED_ZOOM = 17;

function createPinIcon() {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;transform:translate(-50%,-100%);">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="#B85028" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
        <circle cx="12" cy="10" r="3" fill="#FFFFFF"/>
      </svg>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

async function reverseGeocode(lat, lng, signal) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lng)}`;
  const res = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error('Reverse geocode failed');
  const data = await res.json();
  return data.display_name || '';
}

async function searchPlaces(query, signal) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(
    query
  )}`;
  const res = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error('Place search failed');
  return res.json();
}

export default function LocationMapModal({
  isOpen,
  initialCoords = null,
  initialAddress = '',
  onClose,
  onConfirm,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const reverseAbortRef = useRef(null);

  const [coords, setCoords] = useState(initialCoords);
  const [address, setAddress] = useState(initialAddress);
  const [isLocating, setIsLocating] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const updateMarkerAndAddress = (lat, lng, { zoomToPin = false } = {}) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const nextCoords = { lat, lng };
    setCoords(nextCoords);
    setStatusMessage('');

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      const marker = L.marker([lat, lng], {
        icon: createPinIcon(),
        draggable: true,
      }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        updateMarkerAndAddress(pos.lat, pos.lng);
      });
      markerRef.current = marker;
    }

    if (zoomToPin) {
      map.setView([lat, lng], PICKED_ZOOM, { animate: true });
    }

    if (reverseAbortRef.current) {
      reverseAbortRef.current.abort();
    }
    const controller = new AbortController();
    reverseAbortRef.current = controller;
    setIsGeocoding(true);

    reverseGeocode(lat, lng, controller.signal)
      .then((foundAddress) => {
        if (!controller.signal.aborted) {
          setAddress(foundAddress || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setAddress((prev) => prev || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsGeocoding(false);
        }
      });
  };

  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return undefined;

    setCoords(initialCoords);
    setAddress(initialAddress);
    setSearchQuery('');
    setSearchResults([]);
    setStatusMessage('');

    const startCenter = initialCoords
      ? [initialCoords.lat, initialCoords.lng]
      : DEFAULT_CENTER;
    const startZoom = initialCoords ? PICKED_ZOOM : DEFAULT_ZOOM;

    const map = L.map(mapContainerRef.current, {
      center: startCenter,
      zoom: startZoom,
      zoomControl: true,
    });
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (initialCoords) {
      const marker = L.marker([initialCoords.lat, initialCoords.lng], {
        icon: createPinIcon(),
        draggable: true,
      }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        updateMarkerAndAddress(pos.lat, pos.lng);
      });
      markerRef.current = marker;
    }

    map.on('click', (e) => {
      updateMarkerAndAddress(e.latlng.lat, e.latlng.lng);
    });

    // Ensure tiles size correctly once modal opens
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    // Automatically try locating user on first open if no pin is set yet
    if (!initialCoords && navigator.geolocation) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (mapInstanceRef.current === map) {
            updateMarkerAndAddress(pos.coords.latitude, pos.coords.longitude, {
              zoomToPin: true,
            });
          }
          setIsLocating(false);
        },
        () => {
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
      );
    }

    return () => {
      window.clearTimeout(resizeTimer);
      if (reverseAbortRef.current) {
        reverseAbortRef.current.abort();
      }
      markerRef.current = null;
      mapInstanceRef.current = null;
      map.remove();
    };
  }, [isOpen]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatusMessage('GPS location is not supported on this browser. Tap on the map instead.');
      return;
    }
    setIsLocating(true);
    setStatusMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateMarkerAndAddress(pos.coords.latitude, pos.coords.longitude, {
          zoomToPin: true,
        });
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setStatusMessage(
          'Could not get GPS location. Please allow location permission or tap directly on the map.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSearch = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setIsSearching(true);
    setStatusMessage('');
    try {
      const results = await searchPlaces(trimmed);
      setSearchResults(results);
      if (!results.length) {
        setStatusMessage('No matching places found. Try a nearby landmark or tap on the map.');
      }
    } catch {
      setStatusMessage('Could not search right now. Tap directly on the map to drop a pin.');
    } finally {
      setIsSearching(false);
    }
  };

  const handlePickSearchResult = (place) => {
    const lat = Number(place.lat);
    const lng = Number(place.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setSearchResults([]);
    setSearchQuery(place.display_name || '');
    updateMarkerAndAddress(lat, lng, { zoomToPin: true });
  };

  const handleConfirm = () => {
    if (!coords) {
      setStatusMessage('Please tap on the map or use Current Location to drop a pin.');
      return;
    }
    const mapUrl = `https://www.google.com/maps?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
    onConfirm({
      lat: coords.lat,
      lng: coords.lng,
      address: address.trim() || `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
      mapUrl,
    });
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-picker-title"
    >
      <div className="flex h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#F8F6F1] text-[#1F1D1A] shadow-2xl sm:h-[82dvh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7E2D9] bg-white px-4 py-3.5">
          <div className="flex items-center gap-2">
            <MapPin className="h-4.5 w-4.5 text-[#B85028]" />
            <h2 id="map-picker-title" className="text-base font-extrabold text-[#1F1D1A]">
              Pin Your Exact Location
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3EFE6] text-[#433E37] hover:bg-[#E7E2D9]"
            aria-label="Close map"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & GPS Controls */}
        <div className="space-y-2 border-b border-[#E7E2D9] bg-[#F8F6F1] px-4 py-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C665E]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
                placeholder="Search area, street, or landmark..."
                className="w-full rounded-xl border border-[#E7E2D9] bg-white py-2 pl-9 pr-3 text-xs text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028]"
              />
            </div>
            <button
              type="button"
              onClick={handleSearch}
              disabled={isSearching || !searchQuery.trim()}
              className="rounded-xl bg-[#1F1D1A] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#35312C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSearching ? 'Searching...' : 'Find'}
            </button>
          </div>

          {searchResults.length > 0 && (
            <ul className="max-h-36 divide-y divide-[#E7E2D9] overflow-y-auto rounded-xl border border-[#E7E2D9] bg-white shadow-sm">
              {searchResults.map((place) => (
                <li key={place.place_id}>
                  <button
                    type="button"
                    onClick={() => handlePickSearchResult(place)}
                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs text-[#1F1D1A] hover:bg-[#F8F6F1]"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B85028]" />
                    <span className="line-clamp-2">{place.display_name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isLocating}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B85028]/35 bg-white px-3 py-1.5 text-xs font-bold text-[#B85028] transition hover:bg-[#FDF3EE] disabled:opacity-60"
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LocateFixed className="h-3.5 w-3.5" />
              )}
              {isLocating ? 'Detecting GPS...' : 'Use Current Location'}
            </button>
            <span className="text-[11px] font-medium text-[#6C665E]">
              Tap map or drag pin
            </span>
          </div>

          {statusMessage && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
              {statusMessage}
            </p>
          )}
        </div>

        {/* Map Canvas */}
        <div className="relative flex-1 bg-stone-200">
          <div ref={mapContainerRef} className="h-full w-full" />
        </div>

        {/* Selected Location Footer */}
        <div className="border-t border-[#E7E2D9] bg-white px-4 py-3.5">
          <div className="mb-3 rounded-xl border border-[#E7E2D9] bg-[#F8F6F1] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6C665E]">
                Selected Location
              </span>
              {isGeocoding && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B85028]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Fetching address...
                </span>
              )}
            </div>
            <p className="mt-1 line-clamp-2 text-xs font-semibold text-[#1F1D1A]">
              {coords
                ? address || `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
                : 'No pin placed yet — tap anywhere on the map above.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="w-full rounded-full bg-[#B85028] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#9F421E] active:scale-[0.99]"
          >
            Confirm Exact Location
          </button>
        </div>
      </div>
    </div>
  );
}
