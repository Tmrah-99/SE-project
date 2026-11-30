import React, { useState } from 'react';
import {
  X,
  Navigation2,
  Battery,
  Clock,
  MapPin,
  CheckCircle2,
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
    name: 'Riyadh → Qassim Corridor',
    origin: { name: 'Riyadh KAFD', lat: 24.7648, lng: 46.6432 },
    dest: { name: 'Buraidah Central, Qassim', lat: 26.326, lng: 43.975 },
  },
  {
    name: 'Riyadh → Dammam Highway',
    origin: { name: 'Riyadh Downtown', lat: 24.7115, lng: 46.6744 },
    dest: { name: 'Dammam Corniche', lat: 26.4344, lng: 50.1033 },
  },
  {
    name: 'Riyadh → Jeddah Coastline',
    origin: { name: 'Riyadh', lat: 24.7136, lng: 46.6753 },
    dest: { name: 'Jeddah Waterfront', lat: 21.6169, lng: 39.1084 },
  },
  {
    name: 'Dubai → Abu Dhabi Fastway',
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/35 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6">
      <div className="relative w-full max-w-3xl bg-voltix-card border border-voltix-border rounded-2xl shadow-surface-lg overflow-hidden p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-voltix-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-voltix-primarySoft text-voltix-primary flex items-center justify-center">
              <Navigation2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-voltix-text tracking-tight">
                Route &amp; Charging Planner
              </h2>
              <p className="text-xs text-voltix-muted">
                Battery optimization and fast-charging stops along Saudi corridors
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close trip planner"
            className="w-8 h-8 rounded-lg bg-voltix-bg text-voltix-muted hover:text-voltix-text flex items-center justify-center border border-voltix-border"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-medium text-voltix-muted">
              Trip Corridor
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
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors flex items-center justify-between ${
                    selectedRoute.name === route.name
                      ? 'bg-voltix-primarySoft text-voltix-primary border-voltix-primary/40'
                      : 'bg-voltix-card text-voltix-text border-voltix-border hover:bg-voltix-bg'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{route.name}</span>
                  </div>
                  {selectedRoute.name === route.name && (
                    <CheckCircle2 className="w-4 h-4 text-voltix-primary shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-voltix-muted">
                Electric Vehicle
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
                className="w-full px-3 py-2.5 rounded-xl bg-voltix-card border border-voltix-border text-xs text-voltix-text focus:outline-none focus:border-voltix-primary font-medium"
              >
                {PRESET_VEHICLES.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.battery} kWh · ~{v.range} km range)
                  </option>
                ))}
              </select>
            </div>

            <div className="p-4 rounded-xl bg-voltix-bg border border-voltix-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-voltix-muted flex items-center gap-1.5">
                  <Battery className="w-4 h-4 text-voltix-primary" />
                  <span>Departure Battery</span>
                </span>
                <span className="text-sm font-semibold text-voltix-primary tabular-nums">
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
                className="w-full accent-voltix-primary h-1.5 bg-voltix-border rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-voltix-dim tabular-nums">
                <span>20%</span>
                <span>60%</span>
                <span>100%</span>
              </div>
            </div>

            <button
              onClick={handlePlanTrip}
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-voltix-primary hover:bg-voltix-primaryHover text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Calculating route…' : 'Calculate Route'}
            </button>
          </div>
        </div>

        {result && (
          <div className="pt-4 border-t border-voltix-border space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
                <span className="text-[11px] text-voltix-muted">Distance</span>
                <p className="text-base font-semibold text-voltix-text tabular-nums mt-0.5">
                  {result.totalDistanceKm} km
                </p>
              </div>
              <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
                <span className="text-[11px] text-voltix-muted">Initial Range</span>
                <p className="text-base font-semibold text-voltix-primary tabular-nums mt-0.5">
                  {result.initialRangeKm} km
                </p>
              </div>
              <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
                <span className="text-[11px] text-voltix-muted">Drive Time</span>
                <p className="text-base font-semibold text-voltix-text tabular-nums mt-0.5">
                  {result.estimatedDrivingTimeMinutes} min
                </p>
              </div>
              <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
                <span className="text-[11px] text-voltix-muted">Charging Stops</span>
                <p
                  className={`text-base font-semibold tabular-nums mt-0.5 ${
                    result.unreachable
                      ? 'text-voltix-danger'
                      : result.stopsCount > 0
                      ? 'text-voltix-warning'
                      : 'text-voltix-primary'
                  }`}
                >
                  {result.stopsCount > 0
                    ? `${result.stopsCount} (${result.totalChargingTimeMinutes}m)`
                    : result.unreachable
                    ? 'Range warning'
                    : 'Direct'}
                </p>
              </div>
            </div>

            {result.warning && (
              <div className="p-3 rounded-xl bg-[#FEE2E2] border border-voltix-danger/20 text-voltix-danger text-xs font-medium flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{result.warning}</span>
              </div>
            )}

            {result.recommendedStops.length > 0 ? (
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-voltix-muted">
                  Recommended Charging Stops
                </h4>
                {result.recommendedStops.map((stop, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-voltix-bg border border-voltix-border flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-voltix-primarySoft text-voltix-primary text-xs font-semibold flex items-center justify-center tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-semibold text-voltix-text">
                          {stop.station.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-voltix-primarySoft text-voltix-primary tabular-nums">
                          {stop.station.fastestKw} kW
                        </span>
                      </div>
                      <p className="text-xs text-voltix-muted tabular-nums">
                        {stop.distanceFromOriginKm} km from departure · Arrive at {stop.batterySocOnArrival}%
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-semibold text-voltix-warning flex items-center justify-end gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        +{stop.recommendedChargeDurationMins} min
                      </span>
                      <span className="text-[11px] text-voltix-dim tabular-nums">
                        Charge to {stop.chargeToSoc}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : !result.unreachable ? (
              <div className="p-3 rounded-xl bg-voltix-primarySoft text-voltix-primary text-xs font-medium flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Non-stop journey — sufficient range to reach destination directly.</span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
