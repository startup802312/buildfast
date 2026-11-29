import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { CITIES_LIST } from '../constants/catalog';
import { GeoLocation, HardwareShop } from '../types';
import { api } from '../services/api';

interface LocationContextType {
  city: string;
  setCity: (city: string) => void;
  zoneMeta: string;
  pinnedLocation: GeoLocation;
  setPinnedLocation: (loc: GeoLocation) => void;
  cityShops: HardwareShop[];
  nearestShop: HardwareShop | null;
  selectedShop: HardwareShop | null;
  selectShop: (shop: HardwareShop | null) => void;
  loadingShops: boolean;
  refreshShops: () => Promise<HardwareShop[]>;
}

const CITY_STORAGE_KEY = 'buildfast_city_v2';
const PIN_STORAGE_KEY = 'buildfast_pin_v1';
const SHOP_STORAGE_KEY = 'buildfast_selected_shop_v2';

const LocationContext = createContext<LocationContextType | null>(null);

export const LocationProvider = ({ children }: { children: ReactNode }) => {
  const [city, setCityState] = useState<string>(() => {
    try {
      const stored = localStorage.getItem(CITY_STORAGE_KEY);
      if (stored && CITIES_LIST.some((c) => c.name === stored)) return stored;
      return CITIES_LIST[0].name;
    } catch {
      return CITIES_LIST[0].name;
    }
  });

  const [pinnedLocation, setPinnedLocationState] = useState<GeoLocation>(() => {
    try {
      const saved = localStorage.getItem(PIN_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as GeoLocation;
    } catch {}
    const def = CITIES_LIST[0];
    return { lat: def.lat, lng: def.lng, label: `${def.name} Express Zone` };
  });

  const [selectedShopId, setSelectedShopId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SHOP_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [cityShops, setCityShops] = useState<HardwareShop[]>([]);
  const [loadingShops, setLoadingShops] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CITY_STORAGE_KEY, city);
    } catch {}
  }, [city]);

  useEffect(() => {
    try {
      localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(pinnedLocation));
    } catch {}
  }, [pinnedLocation]);

  useEffect(() => {
    try {
      if (selectedShopId) localStorage.setItem(SHOP_STORAGE_KEY, selectedShopId);
      else localStorage.removeItem(SHOP_STORAGE_KEY);
    } catch {}
  }, [selectedShopId]);

  const refreshShops = useCallback(async (): Promise<HardwareShop[]> => {
    setLoadingShops(true);
    try {
      const list = await api.getShops({
        city,
        lat: pinnedLocation.lat,
        lng: pinnedLocation.lng,
      });
      setCityShops(list);
      return list;
    } catch {
      setCityShops([]);
      return [];
    } finally {
      setLoadingShops(false);
    }
  }, [city, pinnedLocation.lat, pinnedLocation.lng]);

  useEffect(() => {
    refreshShops();
  }, [refreshShops]);

  const nearestShop = cityShops.find((s) => s.status !== 'offline') || cityShops[0] || null;
  // Require explicit customer store selection (selectedShop stays null until customer selects a store)
  const selectedShop = selectedShopId
    ? cityShops.find((s) => s.id === selectedShopId) || null
    : null;

  const selectShop = (shop: HardwareShop | null) => {
    setSelectedShopId(shop ? shop.id : null);
  };

  const setCity = (next: string) => {
    setCityState(next);
    setSelectedShopId(null);
    const meta = CITIES_LIST.find((c) => c.name === next);
    if (meta) {
      setPinnedLocationState({
        lat: meta.lat,
        lng: meta.lng,
        label: `${meta.name} Central Dispatch Hub`,
      });
    }
  };

  const setPinnedLocation = (loc: GeoLocation) => {
    setPinnedLocationState(loc);
    const curCityMeta = CITIES_LIST.find((c) => c.name === city);
    const toKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLng = ((lng2 - lng1) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };
    const curDist = curCityMeta ? toKm(loc.lat, loc.lng, curCityMeta.lat, curCityMeta.lng) : 999;
    if (curDist > 45) {
      let best = CITIES_LIST[0];
      let bestD = Infinity;
      for (const c of CITIES_LIST) {
        const d = toKm(loc.lat, loc.lng, c.lat, c.lng);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      if (bestD < 45 && best.name !== city) {
        setCityState(best.name);
        setSelectedShopId(null);
      }
    }
  };

  const zoneMeta = CITIES_LIST.find((c) => c.name === city)?.zone || '60-Min Dispatch Zone';

  return (
    <LocationContext.Provider
      value={{
        city,
        setCity,
        zoneMeta,
        pinnedLocation,
        setPinnedLocation,
        cityShops,
        nearestShop,
        selectedShop,
        selectShop,
        loadingShops,
        refreshShops,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationZone = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationZone must be used within LocationProvider');
  return ctx;
};
