import React, { useState } from 'react';
import {
  X,
  Navigation2,
  Zap,
  Battery,
  Clock,
  ArrowRight,
  MapPin,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import api from '../../services/api';
import { TripPlanResult } from '../../types';

interface TripPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_ROUTES = [
  {
    name: 'Riyadh ➔ Qassim Corridor',
    origin: { name: 'Riyadh KAFD', lat: 24.7648, lng: 46.6432 },
    dest: { name: 'Buraidah Central, Qassim', lat: 26.326, lng: 43.975 },
  },
  {
    name: 'Riyadh ➔ Dammam Highway',
    origin: { name: 'Riyadh Downtown', lat: 24.7115, lng: 46.6744 },
    dest: { name: 'Dammam Corniche', lat: 26.4344, lng: 50.1033 },
  },
  {
    name: 'Riyadh ➔ Jeddah Coastline',
    origin: { name: 'Riyadh', lat: 24.7136, lng: 46.6753 },
    dest: { name: 'Jeddah Waterfront', lat: 21.6169, lng: 39.1084 },
  },
  {
    name: 'Dubai ➔ Abu Dhabi Fastway',
    origin: { name: 'Downtown Dubai', lat: 25.1972, lng: 55.2744 },
    dest: { name: 'Abu Dhabi Corniche', lat: 24.4539, lng: 54.3773 },
  },
];

const PRESET_VEHICLES = [
  { name: 'Tesla Model 3 Long Range', battery: 75, efficiency: 16.5, range: 495 },
  { name: 'Porsche Taycan 4S', battery: 93.4, efficiency: 21.0, range: 450 },
  { name: 'Lucid Air Grand Touring', battery: 112, efficiency: 15.5, range: 680 },
  { name: 'Hyundai Ioniq 5 AWD', battery: 77.4, efficiency: 18.0, range: 430 },
];

export const TripPlannerModal: React.FC<TripPlannerModalProps> = ({ isOpen, onClose }) => {
  const [selectedRoute, setSelectedRoute] = useState(PRESET_ROUTES[0]);
  const [selectedVehicle, setSelectedVehicle] = useState(PRESET_VEHICLES[0]);
  const [currentSoc, setCurrentSoc] = useState(85);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TripPlanResult | null>(null);

  if (!isOpen) return null;

  const handlePlanTrip = async () => {
    try {
      setLoading(true);
      const res = await api.post('/trip/plan', {
        originName: selectedRoute.origin.name,
        originLat: selectedRoute.origin.lat,
        originLng: selectedRoute.origin.lng,
        destName: selectedRoute.dest.name,
        destLat: selectedRoute.dest.lat,
        destLng: selectedRoute.dest.lng,
        batteryCapacityKwh: selectedVehicle.battery,
        currentSoc,
        efficiencyKwhPer100Km: selectedVehicle.efficiency,
      });

      if (res.data.success) {
        setResult(res.data.trip);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to calculate trip route');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-voltix-card border border-voltix-border rounded-3xl shadow-glow-card overflow-hidden p-6 sm:p-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-voltix-primary/20 text-voltix-primary flex items-center justify-center border border-voltix-primary/30">
              <Navigation2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                Smart EV Route & Charging Planner
              </h2>
              <p className="text-xs text-voltix-dim">
                Intelligent battery optimization and ultra-fast charging stops
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-voltix-bg text-voltix-muted hover:text-white flex items-center justify-center border border-voltix-border"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Preset Route Select */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-voltix-dim uppercase tracking-wider">
              Select Trip Corridor
            </label>
            <div className="space-y-2">
              {PRESET_ROUTES.map((route, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setSelectedRoute(route);
                    setResult(null);
                  }}
                  className={`w-full text-left p-3 rounded-2xl border text-xs font-semibold transition-all flex items-center justify-between ${
                    selectedRoute.name === route.name
                      ? 'bg-voltix-primary/10 text-voltix-primary border-voltix-primary/40 shadow-glow-primary'
                      : 'bg-voltix-bg text-slate-300 border-voltix-border hover:bg-voltix-cardHover'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{route.name}</span>
                  </div>
                  {selectedRoute.name === route.name && <CheckCircle2 className="w-4 h-4 text-voltix-primary" />}
                </button>
              ))}
            </div>
          </div>

          {/* Vehicle & Battery Controls */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-voltix-dim uppercase tracking-wider">
                Electric Vehicle Model
              </label>
              <select
                value={selectedVehicle.name}
                onChange={(e) => {
                  const found = PRESET_VEHICLES.find((v) => v.name === e.target.value);
                  if (found) {
                    setSelectedVehicle(found);
                    setResult(null);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-voltix-bg border border-voltix-border text-xs text-slate-200 focus:outline-none focus:border-voltix-primary font-medium"
              >
                {PRESET_VEHICLES.map((v) => (
                  <option key={v.name} value={v.name} className="bg-voltix-card">
                    {v.name} ({v.battery} kWh • ~{v.range} km range)
                  </option>
                ))}
              </select>
            </div>

            {/* Current Battery % Slider */}
            <div className="p-4 rounded-2xl bg-voltix-bg border border-voltix-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-voltix-dim uppercase flex items-center space-x-1.5">
                  <Battery className="w-4 h-4 text-voltix-primary" />
                  <span>Departure Battery Charge</span>
                </span>
                <span className="text-sm font-extrabold text-voltix-primary">
                  {currentSoc}%
                </span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={currentSoc}
                onChange={(e) => {
                  setCurrentSoc(parseInt(e.target.value, 10));
                  setResult(null);
                }}
                className="w-full accent-voltix-primary h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-voltix-dim font-medium">
                <span>20% (Low)</span>
                <span>80% (Recommended)</span>
                <span>100% (Full)</span>
              </div>
            </div>

            <button
              onClick={handlePlanTrip}
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-extrabold uppercase tracking-wider shadow-glow-primary transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 fill-voltix-bg" />
              <span>{loading ? 'Analyzing Charging Network...' : 'Calculate Optimal Route'}</span>
            </button>
          </div>
        </div>

        {/* Results Card */}
        {result && (
          <div className="p-5 rounded-3xl bg-voltix-bg border border-voltix-border/80 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-voltix-card border border-voltix-border">
                <span className="text-[10px] font-bold text-voltix-dim uppercase">Total Distance</span>
                <p className="text-lg font-black text-white mt-0.5">{result.totalDistanceKm} km</p>
              </div>
              <div className="p-3 rounded-2xl bg-voltix-card border border-voltix-border">
                <span className="text-[10px] font-bold text-voltix-dim uppercase">Initial Range</span>
                <p className="text-lg font-black text-voltix-primary mt-0.5">{result.initialRangeKm} km</p>
              </div>
              <div className="p-3 rounded-2xl bg-voltix-card border border-voltix-border">
                <span className="text-[10px] font-bold text-voltix-dim uppercase">Estimated Drive</span>
                <p className="text-lg font-black text-slate-200 mt-0.5">{result.estimatedDrivingTimeMinutes} mins</p>
              </div>
              <div className="p-3 rounded-2xl bg-voltix-card border border-voltix-border">
                <span className="text-[10px] font-bold text-voltix-dim uppercase">Charging Stops</span>
                <p className={`text-lg font-black mt-0.5 ${result.unreachable ? 'text-rose-400' : result.stopsCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {result.stopsCount > 0
                    ? `${result.stopsCount} stop (${result.totalChargingTimeMinutes}m)`
                    : result.unreachable
                    ? 'Range warning'
                    : '0 stops needed'}
                </p>
              </div>
            </div>

            {result.warning && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{result.warning}</span>
              </div>
            )}

            {/* Stops Itinerary */}
            {result.recommendedStops.length > 0 ? (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-voltix-dim uppercase tracking-wider">
                  Recommended Fast-Charge Stops Along Highway
                </h4>
                {result.recommendedStops.map((stop, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-voltix-card border border-voltix-border flex items-center justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="w-5 h-5 rounded-full bg-voltix-primary/20 text-voltix-primary text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-bold text-white">{stop.station.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-voltix-primary/10 text-voltix-primary border border-voltix-primary/30">
                          {stop.station.fastestKw} kW DC
                        </span>
                      </div>
                      <p className="text-xs text-voltix-dim">
                        {stop.distanceFromOriginKm} km from departure • Arrive at {stop.batterySocOnArrival}% SOC
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-black text-amber-400 flex items-center justify-end space-x-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>+{stop.recommendedChargeDurationMins} mins</span>
                      </span>
                      <span className="text-[10px] text-voltix-dim">
                        Charge up to {stop.chargeToSoc}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : !result.unreachable ? (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold text-center flex items-center justify-center space-x-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Non-stop journey! Your vehicle has sufficient range to reach destination directly.</span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
