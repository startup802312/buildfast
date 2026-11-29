import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import toast from 'react-hot-toast';
import { LocateFixed, MapPin, Search, Zap, CheckCircle2, Navigation, X, Loader2 } from 'lucide-react';
import { GeoLocation } from '../types';
import { CITIES_LIST } from '../constants/catalog';
import { api } from '../services/api';

interface GeoSuggestion {
  lat: number;
  lng: number;
  label: string;
  shortName: string;
  area: string;
  city?: string;
  source: string;
}

interface SiteLocationMapPickerProps {
  value: GeoLocation;
  city: string;
  onChange: (loc: GeoLocation, resolvedAddress?: string) => void;
  height?: number;
  readOnly?: boolean;
}

const PIN_ICON = L.divIcon({
  className: 'bf-map-pin',
  html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
    <div style="width:34px;height:34px;border-radius:9999px;background:#762536;border:3px solid #fffdf9;box-shadow:0 4px 14px rgba(52,45,40,0.38);display:flex;align-items:center;justify-content:center;">
      <div style="width:10px;height:10px;border-radius:9999px;background:#e9d7b9;"></div>
    </div>
    <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:9px solid #762536;margin-top:-2px;"></div>
  </div>`,
  iconSize: [0, 0],
  iconAnchor: [0, 0],
});

const HUB_ICON = L.divIcon({
  className: 'bf-hub-pin',
  html: `<div style="transform:translate(-50%,-50%);width:22px;height:22px;border-radius:9999px;background:#b88a4e;border:2.5px solid #fffdf9;box-shadow:0 2px 8px rgba(52,45,40,0.3);display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:900;">H</div>`,
  iconSize: [0, 0],
  iconAnchor: [0, 0],
});

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const SiteLocationMapPicker = ({
  value,
  city,
  onChange,
  height = 260,
  readOnly = false,
}: SiteLocationMapPickerProps) => {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const hubMarkerRef = useRef<L.Marker | null>(null);
  const zoneCircleRef = useRef<L.Circle | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const skipNextSuggestRef = useRef(false);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const cityRef = useRef(city);
  cityRef.current = city;

  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [suggestions, setSuggestions] = useState<GeoSuggestion[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [landmarks, setLandmarks] = useState<Array<{ name: string; city: string; lat: number; lng: number }>>([]);

  useEffect(() => {
    api
      .geoLandmarks(city)
      .then(setLandmarks)
      .catch(() => setLandmarks([]));
  }, [city]);

  // Dismiss autocomplete dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live address autocomplete
  useEffect(() => {
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false;
      return;
    }

    const q = searchText.trim();
    if (!q) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSuggestLoading(true);
      try {
        const res = await api.geoSuggest(q, cityRef.current);
        setSuggestions(res.suggestions || []);
        setActiveIdx(-1);
        setDropdownOpen(true);
      } catch {
        setSuggestions([]);
      } finally {
        setSuggestLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [searchText]);

  const moveMapNow = (lat: number, lng: number, zoom = 15) => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    map.invalidateSize();
    marker.setLatLng([lat, lng]);
    const targetZoom = Math.max(map.getZoom(), zoom);
    map.setView([lat, lng], targetZoom, { animate: true });
    const cityMeta = CITIES_LIST.find((c) => c.name === cityRef.current) || CITIES_LIST[0];
    routeLineRef.current?.setLatLngs([
      [cityMeta.lat, cityMeta.lng],
      [lat, lng],
    ]);
  };

  const selectSuggestion = (opt: GeoSuggestion) => {
    skipNextSuggestRef.current = true;
    setSearchText(opt.shortName || opt.label);
    setDropdownOpen(false);
    setActiveIdx(-1);
    moveMapNow(opt.lat, opt.lng, 15);
    onChangeRef.current({ lat: opt.lat, lng: opt.lng, label: opt.label }, opt.label);
    toast.success(`Map centered at ${opt.shortName || opt.label}`);
  };

  const commitCoords = async (lat: number, lng: number, presetLabel?: string) => {
    const rLat = Number(lat.toFixed(6));
    const rLng = Number(lng.toFixed(6));
    const immediateLabel = presetLabel || `Pinned Site (${rLat.toFixed(4)}, ${rLng.toFixed(4)})`;

    moveMapNow(rLat, rLng, presetLabel ? 14 : 13);
    onChangeRef.current({ lat: rLat, lng: rLng, label: immediateLabel }, immediateLabel);

    if (!presetLabel) {
      try {
        const res = await api.geoReverse(rLat, rLng, cityRef.current);
        if (res?.label) {
          onChangeRef.current({ lat: rLat, lng: rLng, label: res.label }, res.label);
        }
      } catch {}
    }
  };

  useEffect(() => {
    const el = mapElRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [value.lat, value.lng],
      zoom: 13,
      scrollWheelZoom: false,
    });

    const osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });

    const esriFallbackLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19,
      }
    );

    osmLayer.on('tileerror', () => {
      if (!map.hasLayer(esriFallbackLayer)) {
        esriFallbackLayer.addTo(map);
      }
    });
    osmLayer.addTo(map);

    const cityMeta = CITIES_LIST.find((c) => c.name === city) || CITIES_LIST[0];

    const zoneCircle = L.circle([cityMeta.lat, cityMeta.lng], {
      radius: 12000,
      color: '#b88a4e',
      weight: 1.5,
      dashArray: '5 5',
      fillColor: '#e9d7b9',
      fillOpacity: 0.14,
    }).addTo(map);

    const hubMarker = L.marker([cityMeta.lat, cityMeta.lng], {
      icon: HUB_ICON,
      interactive: false,
    }).addTo(map);

    const routeLine = L.polyline(
      [
        [cityMeta.lat, cityMeta.lng],
        [value.lat, value.lng],
      ],
      { color: '#762536', weight: 2.5, dashArray: '6 6', opacity: 0.75 }
    ).addTo(map);

    const marker = L.marker([value.lat, value.lng], {
      icon: PIN_ICON,
      draggable: !readOnly,
    }).addTo(map);

    if (!readOnly) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        commitCoords(e.latlng.lat, e.latlng.lng);
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        commitCoords(pos.lat, pos.lng);
      });
    }

    mapRef.current = map;
    markerRef.current = marker;
    hubMarkerRef.current = hubMarker;
    zoneCircleRef.current = zoneCircle;
    routeLineRef.current = routeLine;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(el);
    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      hubMarkerRef.current = null;
      zoneCircleRef.current = null;
      routeLineRef.current = null;
    };
  }, []);

  // Sync external coordinate / city updates cleanly
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const cityMeta = CITIES_LIST.find((c) => c.name === city) || CITIES_LIST[0];

    mapRef.current.invalidateSize();
    markerRef.current.setLatLng([value.lat, value.lng]);
    mapRef.current.setView([value.lat, value.lng], Math.max(mapRef.current.getZoom(), 13), {
      animate: true,
    });

    hubMarkerRef.current?.setLatLng([cityMeta.lat, cityMeta.lng]);
    zoneCircleRef.current?.setLatLng([cityMeta.lat, cityMeta.lng]);
    routeLineRef.current?.setLatLngs([
      [cityMeta.lat, cityMeta.lng],
      [value.lat, value.lng],
    ]);
  }, [value.lat, value.lng, city]);

  const handleUseGps = () => {
    const cityMeta = CITIES_LIST.find((c) => c.name === city) || CITIES_LIST[0];
    if (!navigator.geolocation) {
      const lat = Number((cityMeta.lat + 0.008).toFixed(6));
      const lng = Number((cityMeta.lng + 0.006).toFixed(6));
      commitCoords(lat, lng, `Near ${cityMeta.name} Express Hub`);
      toast('Browser GPS unavailable — pinned near local express hub.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await commitCoords(pos.coords.latitude, pos.coords.longitude);
        toast.success('Site GPS location pinned!');
        setLocating(false);
      },
      async () => {
        const lat = Number((cityMeta.lat + 0.009).toFixed(6));
        const lng = Number((cityMeta.lng + 0.007).toFixed(6));
        await commitCoords(lat, lng);
        toast('Desktop GPS blocked — pinned to active city sector (click map to adjust).');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 3500, maximumAge: 60000 }
    );
  };

  const handleSearchPin = async () => {
    if (dropdownOpen && activeIdx >= 0 && suggestions[activeIdx]) {
      selectSuggestion(suggestions[activeIdx]);
      return;
    }

    const q = searchText.trim();
    if (!q) {
      setDropdownOpen(true);
      return;
    }

    setSearching(true);
    try {
      const res = await api.geoSearch(q, city);
      const list = res.suggestions && res.suggestions.length > 0
        ? res.suggestions
        : [{ lat: res.lat, lng: res.lng, label: res.label, shortName: q, area: city, source: res.source }];

      setSuggestions(list);
      moveMapNow(res.lat, res.lng, 15);
      onChangeRef.current({ lat: res.lat, lng: res.lng, label: res.label }, res.label);
      setDropdownOpen(list.length > 1);
      toast.success(
        list.length > 1
          ? `Moved map to ${list[0].shortName} (${list.length} matching options shown)`
          : `Map redirected to ${list[0].shortName}`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Location not found — click map directly.');
    } finally {
      setSearching(false);
    }
  };

  // Show either search suggestions or city landmarks when input focused while empty
  const dropdownItems: GeoSuggestion[] =
    searchText.trim().length > 0
      ? suggestions
      : landmarks.map((lm) => {
          const parts = lm.name.split(',');
          return {
            lat: lm.lat,
            lng: lm.lng,
            label: lm.name,
            shortName: parts[0].trim(),
            area: parts.slice(1).join(',').trim() || lm.city,
            city: lm.city,
            source: 'local',
          };
        });

  const cityMeta = CITIES_LIST.find((c) => c.name === city) || CITIES_LIST[0];
  const distKm = haversineKm(cityMeta.lat, cityMeta.lng, value.lat, value.lng);
  const etaMins = Math.min(58, Math.max(18, Math.round(18 + distKm * 3.2)));

  return (
    <div className="space-y-2.5">
      {!readOnly && (
        <>
          <div className="flex flex-col sm:flex-row gap-2">
            <div ref={searchBoxRef} className="relative flex-1 z-[1100]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8a7f74]" />
              <input
                type="text"
                value={searchText}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setDropdownOpen(true);
                    setActiveIdx((i) => Math.min(dropdownItems.length - 1, i + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIdx((i) => Math.max(0, i - 1));
                  } else if (e.key === 'Escape') {
                    setDropdownOpen(false);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearchPin();
                  }
                }}
                placeholder={`Search area, sector, city or landmark...`}
                aria-label="Search site location on map"
                aria-autocomplete="list"
                className="w-full h-10 pl-8 pr-24 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] text-xs text-[#342d28]"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchText('');
                    setSuggestions([]);
                    setDropdownOpen(true);
                  }}
                  aria-label="Clear search"
                  className="absolute right-14 top-1/2 -translate-y-1/2 p-1 text-[#8a7f74] hover:text-[#342d28]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleSearchPin}
                disabled={searching}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[#faf5ed] border border-[#e2d8cb] px-2.5 py-1 text-[11px] font-semibold text-[#762536] hover:border-[#b88a4e]"
              >
                {searching ? '...' : 'Find'}
              </button>

              {/* Autocomplete Options Dropdown */}
              {dropdownOpen && (dropdownItems.length > 0 || suggestLoading) && (
                <div
                  role="listbox"
                  aria-label="Matching map locations"
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-[1200] max-h-60 overflow-y-auto rounded-xl border border-[#e2d8cb] bg-white shadow-[0_14px_32px_rgba(36,26,21,0.18)] divide-y divide-[#f3ece2]"
                >
                  {suggestLoading && dropdownItems.length === 0 ? (
                    <div className="flex items-center gap-2 px-3.5 py-3 text-xs text-[#73685c]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#762536]" />
                      <span>Searching locations across India...</span>
                    </div>
                  ) : (
                    <>
                      <div className="bg-[#faf5ed] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#987047] flex items-center justify-between">
                        <span>
                          {searchText.trim()
                            ? `Select Location (${dropdownItems.length} options)`
                            : `Popular Site Hubs in ${city}`}
                        </span>
                        {suggestLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                      </div>
                      {dropdownItems.map((opt, idx) => (
                        <button
                          key={`${opt.lat}-${opt.lng}-${opt.label}`}
                          type="button"
                          role="option"
                          aria-selected={activeIdx === idx}
                          onMouseDown={(e) => {
                            // Use onMouseDown so selection triggers before blur/outside click
                            e.preventDefault();
                            selectSuggestion(opt);
                          }}
                          className={`w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left transition ${
                            activeIdx === idx ? 'bg-[#faf5ed]' : 'hover:bg-[#fcfaf6]'
                          }`}
                        >
                          <MapPin className="h-4 w-4 shrink-0 text-[#762536] mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#342d28] truncate">
                              {opt.shortName}
                            </div>
                            <div className="text-[11px] text-[#73685c] truncate">
                              {opt.area || opt.label}
                            </div>
                          </div>
                          <span className="shrink-0 rounded bg-[#f4ece0] px-1.5 py-0.5 text-[9.5px] font-semibold uppercase text-[#8a6d4b]">
                            {opt.source === 'local' ? 'Hub' : 'Map'}
                          </span>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#762536] bg-[#faf5ed] px-3.5 text-xs font-semibold text-[#762536] hover:bg-[#762536] hover:text-white transition"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>{locating ? 'Locating GPS...' : 'Use Current GPS'}</span>
            </button>
          </div>

          {landmarks.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-semibold text-[#80766d]">Quick sites:</span>
              {landmarks.map((lm) => (
                <button
                  key={lm.name}
                  type="button"
                  onClick={() => commitCoords(lm.lat, lm.lng, lm.name)}
                  className="rounded-full border border-[#e5d8c6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5c5045] hover:border-[#b88a4e] hover:text-[#762536]"
                >
                  {lm.name.split(',')[0]}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Map Container */}
      <div className="relative overflow-hidden rounded-xl border border-[#e2d8cb] bg-[#faf4ea]">
        <div ref={mapElRef} style={{ height, width: '100%' }} className="z-0" />
        <div className="pointer-events-none absolute top-2.5 right-2.5 z-[400] inline-flex items-center gap-1.5 rounded-full border border-[#e5d8c6] bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#762536] shadow-xs">
          <Zap className="h-3 w-3 text-[#b88a4e]" />
          <span>~{etaMins} min ETA ({distKm.toFixed(1)} km)</span>
        </div>
        {!readOnly && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] rounded-lg bg-[#241a15]/80 px-2.5 py-1 text-[10.5px] font-medium text-[#f5ebe0]">
            Click map or drag pin to set exact gate
          </div>
        )}
      </div>

      {/* GPS Coordinates Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#eee4d6] bg-[#faf5ed] px-3 py-2 text-[11px] text-[#5c5045]">
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#762536]" />
          <span className="truncate font-medium">
            {value.label || `GPS Pin: ${value.lat.toFixed(4)}, ${value.lng.toFixed(4)}`}
          </span>
        </span>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#3b7d3c]">
            <CheckCircle2 className="h-3 w-3" />
            {value.lat.toFixed(4)}, {value.lng.toFixed(4)}
          </span>
          <a
            href={`https://www.google.com/maps?q=${value.lat},${value.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-[#762536] hover:underline"
          >
            <Navigation className="h-3 w-3" />
            <span>Maps</span>
          </a>
        </div>
      </div>
    </div>
  );
};
