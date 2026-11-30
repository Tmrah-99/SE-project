import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  const { user } = useAuthStore();
  const { openChargingModal } = useChargingStore();
  const canCharge = !user || user.role === 'USER';
  const [stations, setStations] = useState<Station[]>([]);
  const [detailStation, setDetailStation] = useState<Station | null>(null);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('All');
  const [sortBy, setSortBy] = useState('rating');
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const { route, showRoute, clearRoute, loadingId } = useStationRoute(userLocation, setUserLocation);

  const fetchStations = async () => {
    try {
      const params: any = {};
      if (search) params.q = search;
      if (city !== 'All') params.city = city;

      const res = await api.get('/stations', { params });
      if (res.data.success) {
        setStations(res.data.stations);
      }
    } catch (err) {
      console.error(err);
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
    openChargingModal(station, connector);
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
      const availableConn =
        station.connectors?.find((c) => c.status !== 'OUT_OF_SERVICE' && c.availableCount > 0) ||
        station.connectors?.[0];
      if (!availableConn) return;
      setDetailStation(null);
      void openChargingModal(station, availableConn);
    },
    [openChargingModal],
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Charging Station Directory
          </h1>
          <p className="text-xs text-voltix-dim mt-1">
            Browse verified high-speed charging infrastructure across Saudi Arabia & UAE
          </p>
        </div>

        {/* Search Input */}
        <div className="w-full sm:w-72 relative">
          <Search className="w-4 h-4 text-voltix-dim absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchStations()}
            placeholder="Search directory..."
            className="w-full pl-9 pr-4 py-2 rounded-2xl bg-voltix-card border border-voltix-border text-xs text-white placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-voltix-card border border-voltix-border">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-voltix-dim uppercase">City:</span>
          {['All', 'Riyadh', 'Jeddah', 'Dubai', 'Al Majma’ah'].map((c) => (
            <button
              key={c}
              onClick={() => setCity(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                city === c
                  ? 'bg-voltix-primary text-voltix-bg font-bold'
                  : 'bg-voltix-bg text-voltix-dim hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-voltix-dim font-bold uppercase">Sort By:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-voltix-bg border border-voltix-border text-slate-300 focus:outline-none text-xs"
          >
            <option value="rating">Highest Rated</option>
            <option value="power">Highest Charging Speed (kW)</option>
            <option value="price">Lowest Price ($/kWh)</option>
          </select>
        </div>
      </div>

      {(route || loadingId) && (
        <div className="h-[420px]">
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

      {/* Grid of Stations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayedStations.map((st) => (
          <StationCard
            key={st.id}
            station={st}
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

      <StationDetailModal
        station={detailStation}
        onClose={() => setDetailStation(null)}
        onStartCharging={handleStartCharging}
        onRefresh={() => fetchStations()}
      />
    </div>
  );
};
