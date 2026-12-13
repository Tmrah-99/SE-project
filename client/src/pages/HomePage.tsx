import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Compass, Zap, Map as MapIcon, List } from 'lucide-react';
import { StationMap } from '../components/map/StationMap';
import { StationCard } from '../components/station/StationCard';
import { StationDetailModal } from '../components/station/StationDetailModal';
import { useAuthStore } from '../store/authStore';
import { useChargingStore } from '../store/chargingStore';
import { useStationRoute } from '../hooks/useStationRoute';
import api from '../services/api';
import { Station, Connector } from '../types';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const { openChargingModal } = useChargingStore();

  const [stations, setStations] = useState<Station[]>([]);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [detailStation, setDetailStation] = useState<Station | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('All');
  const [connectorType, setConnectorType] = useState('All');
  const [fastOnly, setFastOnly] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('map');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const { route, showRoute, clearRoute, loadingId } = useStationRoute(userLocation, setUserLocation);

  const canCharge = !user || user.role === 'USER';

  const displayedStations = useMemo(() => {
    return [...stations].sort((a, b) => {
      const distanceA = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const distanceB = b.distanceKm ?? Number.POSITIVE_INFINITY;
      if (distanceA !== distanceB) return distanceA - distanceB;
      return a.name.localeCompare(b.name);
    });
  }, [stations]);

  const fetchStations = async (lat?: number, lng?: number) => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchQuery.trim()) params.q = searchQuery.trim();
      if (cityFilter !== 'All') params.city = cityFilter;
      if (connectorType !== 'All') params.connectorType = connectorType;
      if (fastOnly) params.minPower = 150;
      if (lat && lng) {
        params.userLat = lat;
        params.userLng = lng;
      }

      const res = await api.get('/stations', { params });
      if (res.data.success) {
        setStations(res.data.stations);
        if (!selectedStation && res.data.stations.length > 0) {
          const initial =
            res.data.stations.find((s: Station) => s.city === 'Riyadh' && s.status === 'AVAILABLE') ||
            res.data.stations.find((s: Station) => s.status === 'AVAILABLE') ||
            res.data.stations[0];
          setSelectedStation(initial);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStations(userLocation?.lat, userLocation?.lng);
  }, [cityFilter, connectorType, fastOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStations(userLocation?.lat, userLocation?.lng);
  };

  const handleFindNearest = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          fetchStations(loc.lat, loc.lng);
        },
        () => {
          const defaultLoc = { lat: 24.7136, lng: 46.6753 };
          setUserLocation(defaultLoc);
          fetchStations(defaultLoc.lat, defaultLoc.lng);
        }
      );
    }
  };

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
    setDetailStation(station);
  }, []);

  const handleOpenDetails = useCallback((station: Station) => {
    setSelectedStation(station);
    setDetailStation(station);
  }, []);

  const handleShowRoute = useCallback(
    (station: Station) => {
      setSelectedStation(station);
      setDetailStation(null);
      setMobileView('map');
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
    <div className="relative h-full w-full flex flex-col lg:flex-row overflow-hidden bg-voltix-bg">
      {/* Left Compact Station Side List */}
      <div
        className={`relative z-20 w-full lg:w-[384px] shrink-0 bg-[#F7FAF8] border-b lg:border-b-0 lg:border-r border-[#DCE7E0] flex flex-col ${
          mobileView === 'list' ? 'h-full lg:h-full' : 'shrink-0 lg:h-full'
        }`}
      >
        <div className="p-4 bg-[#F1F8F4] border-b border-[#D7E6DD] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-display text-[15px] sm:text-[18px] font-bold text-voltix-text tracking-[-0.025em] leading-tight whitespace-nowrap">
              Charging stations
            </h1>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex lg:hidden rounded-lg bg-[#E4F0EA] p-0.5 border border-[#CBE0D5]">
                <button
                  type="button"
                  onClick={() => setMobileView('map')}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                    mobileView === 'map'
                      ? 'bg-white text-[#0D7A52] shadow-surface-sm'
                      : 'text-[#426054]'
                  }`}
                >
                  <MapIcon className="w-3 h-3" />
                  <span>Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileView('list')}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                    mobileView === 'list'
                      ? 'bg-white text-[#0D7A52] shadow-surface-sm'
                      : 'text-[#426054]'
                  }`}
                >
                  <List className="w-3 h-3" />
                  <span>List</span>
                </button>
              </div>
              <button
                type="button"
                onClick={handleFindNearest}
                className="px-2.5 py-1.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-surface-sm"
                title="Sort by distance from your location"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Nearest</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-[#4A7564] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search station, street, or city..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#D2E2D8] text-xs text-voltix-text placeholder-[#607A70] focus:outline-none focus:border-voltix-primary focus:ring-2 focus:ring-[#0D7A52]/15"
            />
          </form>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-[#D2E2D8] text-xs text-voltix-text focus:outline-none focus:border-voltix-primary"
            >
              <option value="All">All cities</option>
              <option value="Riyadh">Riyadh</option>
              <option value="Jeddah">Jeddah</option>
              <option value="Dammam">Dammam</option>
              <option value="Al Khobar">Al Khobar</option>
              <option value="Makkah">Makkah</option>
              <option value="Madinah">Madinah</option>
              <option value="Buraidah">Buraidah</option>
              <option value="Al-Ahsa">Al-Ahsa</option>
              <option value="Taif">Taif</option>
              <option value="Abha">Abha</option>
              <option value="Al Majma’ah">Al Majma’ah</option>
              <option value="Al-Quwayiyah">Al-Quwayiyah</option>
              <option value="Dubai">Dubai</option>
            </select>

            <select
              aria-label="Filter by connector"
              value={connectorType}
              onChange={(e) => setConnectorType(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-[#D2E2D8] text-xs text-voltix-text focus:outline-none focus:border-voltix-primary"
            >
              <option value="All">All plugs</option>
              <option value="CCS2">CCS2</option>
              <option value="TESLA_SUPERCHARGER">Tesla</option>
              <option value="TYPE_2">Type 2</option>
              <option value="CHAdeMO">CHAdeMO</option>
            </select>

            <button
              type="button"
              onClick={() => setFastOnly((v) => !v)}
              aria-pressed={fastOnly}
              title="150kW+ fast chargers only"
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors ${
                fastOnly
                  ? 'bg-voltix-primary text-white border-voltix-primary'
                  : 'bg-[#E6F4EC] text-[#0A6242] border-[#C1E2D1] hover:bg-[#D9EFE3]'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span className="font-display tabular-nums">150kW+</span>
            </button>
          </div>
        </div>

        <div
          className={`flex-1 overflow-y-auto p-3 space-y-2.5 ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          <p className="px-1 text-[11px] font-medium text-[#446357] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0D7A52]" aria-hidden="true" />
            <span>
              <span className="font-display font-semibold tabular-nums text-[#1F4A3B]">
                {displayedStations.length}
              </span>{' '}
              {displayedStations.length === 1 ? 'location' : 'locations'}
            </span>
          </p>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-24 rounded-xl bg-[#EBF3EE] animate-pulse" />
              ))}
            </div>
          ) : displayedStations.length > 0 ? (
            displayedStations.map((st, idx) => (
              <StationCard
                key={st.id}
                station={st}
                variant="compact"
                enterIndex={idx}
                isSelected={selectedStation?.id === st.id}
                onSelect={handleSelectStation}
                onOpenDetails={handleOpenDetails}
                onQuickCharge={canCharge ? handleQuickCharge : undefined}
                onShowRoute={handleShowRoute}
                routeLoading={loadingId === st.id}
                routeSummary={route?.stationId === st.id ? route : null}
              />
            ))
          ) : (
            <div className="p-6 text-center text-xs text-voltix-dim">
              No charging stations match your active filters.
            </div>
          )}
        </div>
      </div>

      {/* Right Full-Height Daylight Map */}
      <div
        className={`${
          mobileView === 'list'
            ? 'absolute inset-0 z-10 lg:static lg:flex-1 lg:min-h-0 lg:h-full'
            : 'flex-1 min-h-[280px] w-full relative z-10 lg:min-h-0 lg:h-full'
        }`}
      >
        <StationMap
          stations={displayedStations}
          selectedStation={selectedStation}
          onSelectStation={(st) => setSelectedStation(st)}
          onOpenDetails={handleOpenDetails}
          onShowRoute={handleShowRoute}
          onClearRoute={clearRoute}
          route={route}
          routeLoadingId={loadingId}
          userLocation={userLocation}
          center={selectedStation ? [selectedStation.lat, selectedStation.lng] : [24.7136, 46.6753]}
        />
      </div>

      {/* Right Slide-Over Station Inspector */}
      <StationDetailModal
        station={detailStation}
        onClose={() => setDetailStation(null)}
        onStartCharging={handleStartCharging}
        onRefresh={() => fetchStations(userLocation?.lat, userLocation?.lng)}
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
