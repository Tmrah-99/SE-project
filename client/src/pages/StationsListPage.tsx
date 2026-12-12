import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StationCard } from '../components/station/StationCard';
import { StationDetailModal } from '../components/station/StationDetailModal';
import { StationMap } from '../components/map/StationMap';
import { useChargingStore } from '../store/chargingStore';
import { useAuthStore } from '../store/authStore';
import { useStationRoute } from '../hooks/useStationRoute';
import api from '../services/api';
import { Station, Connector } from '../types';
import { Search } from 'lucide-react';

export const StationsListPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const { openChargingModal } = useChargingStore();
  const canCharge = !user || user.role === 'USER';

  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailStation, setDetailStation] = useState<Station | null>(null);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('All');
  const [sortBy, setSortBy] = useState('rating');
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const { route, showRoute, clearRoute, loadingId } = useStationRoute(userLocation, setUserLocation);

  const fetchStations = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (search.trim()) params.q = search.trim();
      if (city !== 'All') params.city = city;

      const res = await api.get('/stations', { params });
      if (res.data.success) {
        setStations(res.data.stations);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const displayedStations = useMemo(() => {
    const list = [...stations];
    if (sortBy === 'power') {
      list.sort((a, b) => (b.maxPower || 0) - (a.maxPower || 0));
    } else if (sortBy === 'price') {
      list.sort((a, b) => (a.minPrice || 0) - (b.minPrice || 0));
    } else {
      list.sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0));
    }
    return list;
  }, [stations, sortBy]);

  useEffect(() => {
    fetchStations();
  }, [city, sortBy]);

  const handleStartCharging = (station: Station, connector: Connector) => {
    setDetailStation(null);
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    void openChargingModal(station, connector);
  };

  const handleSelectStation = useCallback((station: Station) => {
    setSelectedStation(station);
  }, []);

  const handleOpenDetails = useCallback((station: Station) => {
    setSelectedStation(station);
    setDetailStation(station);
  }, []);

  const handleShowRoute = useCallback(
    (station: Station) => {
      setSelectedStation(station);
      void showRoute(station);
    },
    [showRoute],
  );

  const handleQuickCharge = useCallback(
    (station: Station) => {
      if (!isAuthenticated) {
        navigate('/login');
        return;
      }
      const availableConn =
        station.connectors?.find((c) => c.status !== 'OUT_OF_SERVICE' && c.availableCount > 0) ||
        station.connectors?.[0];
      if (!availableConn) return;
      setDetailStation(null);
      void openChargingModal(station, availableConn);
    },
    [isAuthenticated, navigate, openChargingModal],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-voltix-text tracking-tight">
            Station directory
          </h1>
          <p className="text-sm text-voltix-muted mt-1">
            Browse charging locations by city, speed, and tariff.
          </p>
        </div>

        <div className="w-full sm:w-72 relative">
          <Search className="w-4 h-4 text-voltix-dim absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchStations()}
            placeholder="Search stations..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-white border border-voltix-border text-xs text-voltix-text placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-voltix-surface border border-voltix-border">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            'All',
            'Riyadh',
            'Jeddah',
            'Dammam',
            'Al Khobar',
            'Makkah',
            'Madinah',
            'Buraidah',
            'Al-Ahsa',
            'Taif',
            'Abha',
            'Al Majma’ah',
            'Al-Quwayiyah',
            'Dubai',
          ].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                city === c
                  ? 'bg-white text-voltix-primary font-semibold border border-voltix-border shadow-surface-sm'
                  : 'text-voltix-muted hover:text-voltix-text'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="station-sort" className="text-voltix-muted font-medium">
            Sort
          </label>
          <select
            id="station-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-voltix-border text-voltix-text text-xs focus:outline-none focus:border-voltix-primary"
          >
            <option value="rating">Highest rated</option>
            <option value="power">Fastest (kW)</option>
            <option value="price">Lowest price</option>
          </select>
        </div>
      </div>

      {(route || loadingId) && (
        <div className="h-[380px] rounded-xl overflow-hidden border border-voltix-border">
          <StationMap
            stations={displayedStations}
            selectedStation={selectedStation}
            onSelectStation={handleSelectStation}
            onOpenDetails={handleOpenDetails}
            onShowRoute={handleShowRoute}
            onClearRoute={clearRoute}
            route={route}
            routeLoadingId={loadingId}
            userLocation={userLocation}
            center={
              selectedStation
                ? [selectedStation.lat, selectedStation.lng]
                : [24.7136, 46.6753]
            }
          />
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-xl bg-white border border-voltix-border overflow-hidden animate-pulse"
            >
              <div className="h-36 bg-voltix-surface" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 w-3/4 rounded bg-voltix-surface" />
                <div className="h-3 w-1/2 rounded bg-voltix-surface" />
                <div className="flex gap-2 pt-1">
                  <div className="h-5 w-20 rounded bg-voltix-surface" />
                  <div className="h-5 w-16 rounded bg-voltix-surface" />
                </div>
              </div>
              <div className="px-4 py-3 border-t border-voltix-border flex justify-between">
                <div className="h-4 w-24 rounded bg-voltix-surface" />
                <div className="h-6 w-16 rounded bg-voltix-surface" />
              </div>
            </div>
          ))}
        </div>
      ) : displayedStations.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedStations.map((st) => (
            <StationCard
              key={st.id}
              station={st}
              variant="grid"
              isSelected={selectedStation?.id === st.id}
              onSelect={handleOpenDetails}
              onOpenDetails={handleOpenDetails}
              onQuickCharge={canCharge ? handleQuickCharge : undefined}
              onShowRoute={handleShowRoute}
              routeLoading={loadingId === st.id}
              routeSummary={route?.stationId === st.id ? route : null}
            />
          ))}
        </div>
      ) : (
        <div className="p-10 rounded-xl bg-white border border-voltix-border text-center text-sm text-voltix-muted">
          No charging stations match your current filters.
        </div>
      )}

      <StationDetailModal
        station={detailStation}
        onClose={() => setDetailStation(null)}
        onStartCharging={handleStartCharging}
        onRefresh={fetchStations}
        onShowRoute={handleShowRoute}
        routeLoading={Boolean(detailStation && loadingId === detailStation.id)}
        routeSummary={
          detailStation && route?.stationId === detailStation.id
            ? {
                distanceKm: route.distanceKm,
                durationMin: route.durationMin,
                fallback: route.fallback,
              }
            : null
        }
      />
    </div>
  );
};
