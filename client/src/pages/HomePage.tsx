import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  BatteryCharging,
  Navigation2,
  MapPin,
  Leaf,
  SlidersHorizontal,
  Compass,
  ArrowRight,
  Shield,
  Gauge,
  Sparkles,
} from 'lucide-react';
import { StationMap } from '../components/map/StationMap';
import { StationCard } from '../components/station/StationCard';
import { StationDetailModal } from '../components/station/StationDetailModal';
import { TripPlannerModal } from '../components/trip/TripPlannerModal';
import { useAuthStore } from '../store/authStore';
import { useChargingStore } from '../store/chargingStore';
import { useStationRoute } from '../hooks/useStationRoute';
import api from '../services/api';
import { Station, Connector } from '../types';

export const HomePage: React.FC = () => {
  const { user, stats } = useAuthStore();
  const { activeSession, openChargingModal } = useChargingStore();

  const [stations, setStations] = useState<Station[]>([]);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [detailStation, setDetailStation] = useState<Station | null>(null);
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState('All');
  const [fastOnly, setFastOnly] = useState(false);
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

  // Fetch stations
  const fetchStations = async (lat?: number, lng?: number) => {
    try {
      setLoading(true);
      const params: any = {};
      if (cityFilter !== 'All') params.city = cityFilter;
      if (fastOnly) params.minPower = 150;
      if (lat && lng) {
        params.userLat = lat;
        params.userLng = lng;
      }

      const res = await api.get('/stations', { params });
      if (res.data.success) {
        setStations(res.data.stations);
        if (!selectedStation && res.data.stations.length > 0) {
          setSelectedStation(res.data.stations[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStations();
  }, [cityFilter, fastOnly]);

  // Find nearest via browser geolocation
  const handleFindNearest = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          fetchStations(loc.lat, loc.lng);
        },
        () => {
          // Fallback to Riyadh coordinates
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

  const carSoc = activeSession ? activeSession.currentSoc : 76;
  const carRange = Math.round((carSoc / 100) * (user?.carRangeKm || 495));

  const isDriver = user?.role === 'USER';
  const isAdmin = user?.role === 'ADMIN';
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      {/* ── HERO CARD: conditional on role ── */}

      {isDriver && (
        /* ── CAR OWNER: Vehicle Telemetry Card ── */
        <div className="relative rounded-3xl bg-gradient-to-r from-voltix-card via-[#141D30] to-voltix-card border border-voltix-border p-6 sm:p-8 shadow-2xl overflow-hidden">
          <div className="absolute -right-20 -bottom-20 w-80 h-80 rounded-full bg-voltix-primary/10 blur-3xl pointer-events-none" />
          <div className="absolute left-1/3 -top-20 w-60 h-60 rounded-full bg-voltix-accent/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Vehicle Model & SOC */}
            <div className="lg:col-span-4 space-y-4">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-voltix-primary/20 text-voltix-primary border border-voltix-primary/30 uppercase tracking-widest inline-flex items-center space-x-1">
                <Zap className="w-3.5 h-3.5 fill-voltix-primary" />
                <span>Active Vehicle Profile</span>
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {user?.carModel || 'Tesla Model 3 Long Range'}
                </h1>
                <p className="text-xs text-voltix-dim mt-1">
                  Connected to Voltix Smart Hub • Plug Type: {user?.carConnector || 'CCS2 Combo'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-voltix-bg/80 border border-voltix-border">
                  <span className="text-[10px] font-bold text-voltix-dim uppercase flex items-center space-x-1">
                    <BatteryCharging className="w-3.5 h-3.5 text-voltix-primary" />
                    <span>State of Charge</span>
                  </span>
                  <div className="flex items-baseline space-x-1 mt-1">
                    <span className="text-2xl font-black text-white">{carSoc}%</span>
                    <span className="text-xs text-voltix-dim">SOC</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-voltix-primary rounded-full transition-all duration-700" style={{ width: `${carSoc}%` }} />
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-voltix-bg/80 border border-voltix-border">
                  <span className="text-[10px] font-bold text-voltix-dim uppercase flex items-center space-x-1">
                    <Gauge className="w-3.5 h-3.5 text-voltix-accent" />
                    <span>Estimated Range</span>
                  </span>
                  <div className="flex items-baseline space-x-1 mt-1">
                    <span className="text-2xl font-black text-white">{carRange}</span>
                    <span className="text-xs text-voltix-dim">km</span>
                  </div>
                  <p className="text-[10px] text-voltix-dim mt-2">~{(carRange * 0.621).toFixed(0)} miles remaining</p>
                </div>
              </div>
            </div>

            {/* Center: Vehicle Visual */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center text-center">
              <div className="relative w-full max-w-sm h-44 rounded-2xl flex items-center justify-center bg-gradient-to-b from-transparent to-voltix-bg/40 border border-voltix-border/40 p-4">
                <img
                  src="https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=800&q=80"
                  alt="Electric Sedan"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover rounded-xl opacity-90 shadow-2xl"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-transparent to-transparent rounded-xl" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold flex items-center space-x-1">
                    <Shield className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Battery Health: 98.4%</span>
                  </span>
                  <span className="text-voltix-primary font-bold">Ready to Drive</span>
                </div>
              </div>
            </div>

            {/* Right: Quick Actions */}
            <div className="lg:col-span-3 flex flex-col justify-center space-y-3">
              <button
                onClick={handleFindNearest}
                className="w-full py-3.5 px-4 rounded-2xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-black uppercase tracking-wider shadow-glow-primary transition-all flex items-center justify-center space-x-2 group cursor-pointer"
              >
                <Compass className="w-4 h-4 fill-voltix-bg group-hover:rotate-45 transition-transform" />
                <span>Find Nearest Fast Charger</span>
              </button>
              <button
                onClick={() => setTripModalOpen(true)}
                className="w-full py-3.5 px-4 rounded-2xl bg-voltix-card hover:bg-voltix-cardHover border border-voltix-border text-slate-200 text-xs font-bold tracking-wide transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Navigation2 className="w-4 h-4 text-voltix-accent" />
                <span>Smart EV Trip Planner</span>
              </button>
              {activeSession ? (
                <button
                  onClick={() => openChargingModal()}
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-center space-x-2 animate-pulse cursor-pointer"
                >
                  <Zap className="w-4 h-4 fill-emerald-400" />
                  <span>Charging in Progress ({activeSession.currentSoc}%)</span>
                </button>
              ) : (
                <div className="p-3 rounded-2xl bg-voltix-bg/50 border border-voltix-border/50 text-[11px] text-voltix-dim text-center">
                  Select any station below to plug in &amp; simulate charging
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {(isAdmin || isSuperAdmin) && (
        /* ── ADMIN / SUPER-ADMIN: Network Overview Card ── */
        <div className="relative rounded-3xl bg-gradient-to-r from-voltix-card via-[#141D30] to-voltix-card border border-voltix-border p-6 sm:p-8 shadow-2xl overflow-hidden">
          <div className="absolute -right-20 -bottom-20 w-80 h-80 rounded-full bg-voltix-accent/10 blur-3xl pointer-events-none" />
          <div className="absolute left-1/4 -top-20 w-60 h-60 rounded-full bg-voltix-primary/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center gap-8">
            {/* Left: Greeting */}
            <div className="flex-1 space-y-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-voltix-accent/20 text-voltix-accent border border-voltix-accent/30 uppercase tracking-widest inline-flex items-center space-x-1">
                <Shield className="w-3.5 h-3.5" />
                <span>{isSuperAdmin ? 'Super Admin Console' : 'Station Admin Console'}</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Welcome back, {user?.name?.split(' ')[0] || 'Admin'} 👋
              </h1>
              <p className="text-sm text-voltix-dim max-w-lg">
                {isSuperAdmin
                  ? 'Full platform control — manage all stations, admins, and platform-wide settings from your portal.'
                  : 'Manage your assigned charging stations, review activity, and keep the network running smoothly.'}
              </p>

              {/* Stat pills */}
              <div className="flex flex-wrap gap-3 pt-2">
                {[
                  { label: 'Stations', value: stations.length, color: 'text-voltix-primary', bg: 'bg-voltix-primary/10 border-voltix-primary/30' },
                  { label: 'Sessions', value: stats?.totalSessions ?? 0, color: 'text-voltix-accent', bg: 'bg-voltix-accent/10 border-voltix-accent/30' },
                  { label: 'Network', value: 'Online', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
                ].map(({ label, value, color, bg }) => (
                  <div key={label} className={`px-4 py-2 rounded-xl border ${bg} flex flex-col items-center min-w-[80px]`}>
                    <span className={`text-xl font-black ${color}`}>{value}</span>
                    <span className="text-[10px] text-voltix-dim uppercase tracking-wide">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Quick portals */}
            <div className="flex flex-col space-y-3 w-full lg:w-64">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="w-full py-3.5 px-4 rounded-2xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-black uppercase tracking-wider shadow-glow-primary transition-all flex items-center justify-center space-x-2 group"
                >
                  <Sparkles className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  <span>Open Admin Dashboard</span>
                </Link>
              )}
              {isSuperAdmin && (
                <>
                  <Link
                    to="/super-admin"
                    className="w-full py-3.5 px-4 rounded-2xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-black uppercase tracking-wider shadow-glow-primary transition-all flex items-center justify-center space-x-2 group"
                  >
                    <Sparkles className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span>Super Admin Portal</span>
                  </Link>
                  <Link
                    to="/admin"
                    className="w-full py-3.5 px-4 rounded-2xl bg-voltix-card hover:bg-voltix-cardHover border border-voltix-border text-slate-200 text-xs font-bold tracking-wide transition-all flex items-center justify-center space-x-2"
                  >
                    <Gauge className="w-4 h-4 text-voltix-accent" />
                    <span>Station Admin View</span>
                  </Link>
                </>
              )}
              <button
                onClick={handleFindNearest}
                className="w-full py-3 px-4 rounded-2xl bg-voltix-card hover:bg-voltix-cardHover border border-voltix-border text-slate-200 text-xs font-bold tracking-wide transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-voltix-primary" />
                <span>Browse Network Map</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FILTER & CITY TABS */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {['All', 'Riyadh', 'Jeddah', 'Dubai', 'Al Majma’ah'].map((city) => (
            <button
              key={city}
              onClick={() => setCityFilter(city)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                cityFilter === city
                  ? 'bg-voltix-card text-voltix-primary border border-voltix-primary/50 shadow-glow-primary'
                  : 'bg-voltix-bg text-voltix-dim hover:text-white border border-voltix-border'
              }`}
            >
              {city}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          <button
            onClick={() => setFastOnly(!fastOnly)}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              fastOnly
                ? 'bg-voltix-primary/20 text-voltix-primary border-voltix-primary/50'
                : 'bg-voltix-bg text-voltix-dim border-voltix-border hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>150kW+ Ultra Fast</span>
          </button>
        </div>
      </div>

      {/* MAIN SPLIT VIEW: STATIONS LIST & LIVE INTERACTIVE MAP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Station Cards Feed */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-voltix-dim">
              Verified Stations ({displayedStations.length})
            </span>
            <span className="text-xs text-voltix-primary font-semibold">
              Live Network Telemetry
            </span>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-44 rounded-2xl bg-voltix-card animate-pulse border border-voltix-border" />
              ))}
            </div>
          ) : displayedStations.length > 0 ? (
            displayedStations.map((st) => (
              <StationCard
                key={st.id}
                station={st}
                isSelected={selectedStation?.id === st.id}
                onSelect={handleSelectStation}
                onOpenDetails={handleOpenDetails}
                onQuickCharge={isDriver || !user ? handleQuickCharge : undefined}
                onShowRoute={handleShowRoute}
                routeLoading={loadingId === st.id}
                routeSummary={route?.stationId === st.id ? route : null}
              />
            ))
          ) : (
            <div className="p-8 rounded-2xl bg-voltix-card border border-voltix-border text-center text-voltix-dim text-xs">
              No charging stations match your active filters.
            </div>
          )}
        </div>

        {/* Right Side: Leaflet Dark Interactive Map */}
        <div className="lg:col-span-7 h-[750px] sticky top-24">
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
      </div>

      {/* ECO IMPACT HIGHLIGHT BANNER */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-950/40 via-voltix-card to-emerald-950/40 border border-emerald-500/20 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
            <Leaf className="w-6 h-6 fill-emerald-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">
              {isDriver ? 'Your Environmental Dividend' : 'Voltix Network Green Impact'}
            </h3>
            <p className="text-xs text-voltix-dim">
              {isDriver
                ? 'By charging with Voltix renewable hubs, you prevent tailpipe fossil emissions with every kWh.'
                : 'Voltix stations deliver renewable-backed energy, accelerating Gulf EV transition and emissions reduction.'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-6 text-center">
          <div>
            <span className="text-[10px] font-bold text-voltix-dim uppercase">
              {isDriver ? 'Total Energy' : 'Clean Power'}
            </span>
            <p className="text-xl font-black text-white">{stats?.totalKwhCharged ?? 0} <span className="text-xs text-voltix-dim">kWh</span></p>
          </div>
          <div className="w-px h-8 bg-voltix-border" />
          <div>
            <span className="text-[10px] font-bold text-voltix-dim uppercase">CO₂ Offset</span>
            <p className="text-xl font-black text-emerald-400">+{stats?.totalCo2SavedKg ?? 0} <span className="text-xs text-emerald-500">kg</span></p>
          </div>
          <div className="w-px h-8 bg-voltix-border" />
          <div>
            <span className="text-[10px] font-bold text-voltix-dim uppercase">
              {isDriver ? 'Tree Equivalency' : 'Network Health'}
            </span>
            <p className="text-xl font-black text-voltix-primary">
              {isDriver ? `${stats?.treesEquivalent ?? 0} 🌳` : '100% Online'}
            </p>
          </div>
        </div>
      </div>

      {/* MODALS */}
      <StationDetailModal
        station={detailStation}
        onClose={() => setDetailStation(null)}
        onStartCharging={handleStartCharging}
        onRefresh={() => fetchStations()}
      />

      <TripPlannerModal
        isOpen={tripModalOpen}
        onClose={() => setTripModalOpen(false)}
      />
    </div>
  );
};
