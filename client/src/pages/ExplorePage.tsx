import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StationMap } from '../components/map/StationMap';
import { StationCard } from '../components/station/StationCard';
import { StationDetailModal } from '../components/station/StationDetailModal';
import { useChargingStore } from '../store/chargingStore';
import { useAuthStore } from '../store/authStore';
import { useStationRoute } from '../hooks/useStationRoute';
import api from '../services/api';
import { Station, Connector } from '../types';
import { Search, Compass } from 'lucide-react';

export const ExplorePage: React.FC = () => {
  const { user } = useAuthStore();
  const { openChargingModal } = useChargingStore();
  const canCharge = !user || user.role === 'USER';
  const [stations, setStations] = useState<Station[]>([]);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [detailStation, setDetailStation] = useState<Station | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('All');
  const [connectorType, setConnectorType] = useState('All');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const { route, showRoute, clearRoute, loadingId } = useStationRoute(userLocation, setUserLocation);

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
      const params: any = {};
      if (searchQuery) params.q = searchQuery;
      if (cityFilter !== 'All') params.city = cityFilter;
      if (connectorType !== 'All') params.connectorType = connectorType;
      if (lat && lng) {
        params.userLat = lat;
        params.userLng = lng;
      }

      const res = await api.get('/stations', { params });
      if (res.data.success) {
        setStations(res.data.stations);
        if (res.data.stations.length > 0 && !selectedStation) {
          setSelectedStation(res.data.stations[0]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStations();
  }, [cityFilter, connectorType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStations();
  };

  const handleLocateMe = () => {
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
    openChargingModal(station, connector);
  };

  const handleSelectStation = useCallback((station: Station) => {
    setSelectedStation(station);
  }, []);

  const handleOpenDetails = useCallback((station: Station) => {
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
    <div className="relative h-[calc(100vh-8rem)] rounded-3xl overflow-hidden border border-voltix-border shadow-2xl bg-voltix-bg flex flex-col md:flex-row">
      
      {/* Floating / Sidebar Search Drawer */}
      <div className="w-full md:w-96 bg-voltix-card/95 backdrop-blur-xl border-r border-voltix-border flex flex-col z-20 h-auto md:h-full">
        
        {/* Search & Action Controls */}
        <div className="p-4 border-b border-voltix-border space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-voltix-dim absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search station, mall, or street..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white placeholder-voltix-dim focus:outline-none focus:border-voltix-primary"
            />
          </form>

          {/* Quick Filters */}
          <div className="flex items-center space-x-2">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-slate-300 focus:outline-none"
            >
              <option value="All">All Cities</option>
              <option value="Riyadh">Riyadh</option>
              <option value="Jeddah">Jeddah</option>
              <option value="Dubai">Dubai</option>
              <option value="Al Majma’ah">Al Majma’ah</option>
            </select>

            <select
              value={connectorType}
              onChange={(e) => setConnectorType(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-slate-300 focus:outline-none"
            >
              <option value="All">All Plugs</option>
              <option value="CCS2">CCS2</option>
              <option value="TESLA_SUPERCHARGER">Tesla</option>
              <option value="TYPE_2">Type 2</option>
              <option value="CHAdeMO">CHAdeMO</option>
            </select>

            <button
              onClick={handleLocateMe}
              className="p-2 rounded-xl bg-voltix-primary/20 text-voltix-primary hover:bg-voltix-primary hover:text-voltix-bg border border-voltix-primary/40 transition-all shrink-0"
              title="Locate me & sort nearest"
            >
              <Compass className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Station Cards List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="text-[11px] font-bold text-voltix-dim uppercase tracking-wider">
            Charging Locations ({displayedStations.length})
          </div>

          {displayedStations.map((st) => (
            <StationCard
              key={st.id}
              station={st}
              isSelected={selectedStation?.id === st.id}
              onSelect={handleSelectStation}
              onOpenDetails={handleOpenDetails}
              onQuickCharge={canCharge ? handleQuickCharge : undefined}
              onShowRoute={handleShowRoute}
              routeLoading={loadingId === st.id}
              routeSummary={route?.stationId === st.id ? route : null}
            />
          ))}
        </div>
      </div>

      {/* Main Interactive Map Canvas */}
      <div className="flex-1 h-full relative">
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
          center={selectedStation ? [selectedStation.lat, selectedStation.lng] : [24.7136, 46.6753]}
        />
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
