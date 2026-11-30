import React, { useState } from 'react';
import {
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Battery,
  Navigation2,
} from 'lucide-react';
import api from '../services/api';
import { TripPlanResult } from '../types';

const PRESET_ROUTES = [
  {
    name: 'Riyadh to Qassim Corridor',
    origin: { name: 'Riyadh KAFD', lat: 24.7648, lng: 46.6432 },
    dest: { name: 'Buraidah Central, Qassim', lat: 26.326, lng: 43.975 },
  },
  {
    name: 'Riyadh to Dammam Highway',
    origin: { name: 'Riyadh Downtown', lat: 24.7115, lng: 46.6744 },
    dest: { name: 'Dammam Corniche', lat: 26.4344, lng: 50.1033 },
  },
  {
    name: 'Riyadh to Jeddah Coastline',
    origin: { name: 'Riyadh', lat: 24.7136, lng: 46.6753 },
    dest: { name: 'Jeddah Waterfront', lat: 21.6169, lng: 39.1084 },
  },
  {
    name: 'Dubai to Abu Dhabi Fastway',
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

export const TripPlannerPage: React.FC = () => {
  const [selectedRoute, setSelectedRoute] = useState(PRESET_ROUTES[0]);
  const [selectedVehicle, setSelectedVehicle] = useState(PRESET_VEHICLES[0]);
  const [currentSoc, setCurrentSoc] = useState(65);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TripPlanResult | null>(null);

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
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-voltix-text tracking-tight">
          Trip planner
        </h1>
        <p className="text-sm text-voltix-muted mt-1">
          Estimate highway range and identify required fast-charging stops before departure.
        </p>
      </div>

      {/* Inline Planner Panel */}
      <div className="p-6 rounded-2xl bg-white border border-voltix-border grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-voltix-text">Route corridor</p>
          <div className="space-y-1.5">
            {PRESET_ROUTES.map((route) => {
              const active = selectedRoute.name === route.name;
              return (
                <button
                  key={route.name}
                  type="button"
                  onClick={() => {
                    setSelectedRoute(route);
                    setResult(null);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition-colors ${
                    active
                      ? 'bg-voltix-primarySoft border-voltix-primary text-voltix-primary font-semibold'
                      : 'bg-voltix-bg border-voltix-border text-voltix-text hover:border-voltix-borderHighlight'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{route.name}</span>
                  </span>
                  {active && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-voltix-text">Vehicle profile</span>
            <select
              value={selectedVehicle.name}
              onChange={(e) => {
                const found = PRESET_VEHICLES.find((v) => v.name === e.target.value);
                if (found) {
                  setSelectedVehicle(found);
                  setResult(null);
                }
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text focus:outline-none focus:bg-white focus:border-voltix-primary"
            >
              {PRESET_VEHICLES.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.battery} kWh · ~{v.range} km)
                </option>
              ))}
            </select>
          </label>

          <div className="p-4 rounded-xl bg-voltix-bg border border-voltix-border space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-voltix-text flex items-center gap-1.5">
                <Battery className="w-4 h-4 text-voltix-primary" />
                Departure charge
              </span>
              <span className="font-semibold text-voltix-primary tabular-nums">{currentSoc}%</span>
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
              className="w-full accent-[#0D7A52] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-voltix-dim tabular-nums">
              <span>20%</span>
              <span>60%</span>
              <span>100%</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePlanTrip}
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <Navigation2 className="w-3.5 h-3.5" />
            <span>{loading ? 'Calculating route...' : 'Calculate route'}</span>
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="p-6 rounded-2xl bg-white border border-voltix-border space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            <div className="p-3.5 rounded-xl bg-voltix-bg border border-voltix-border">
              <p className="text-[11px] text-voltix-dim">Distance</p>
              <p className="text-lg font-semibold text-voltix-text mt-0.5">{result.totalDistanceKm} km</p>
            </div>
            <div className="p-3.5 rounded-xl bg-voltix-bg border border-voltix-border">
              <p className="text-[11px] text-voltix-dim">Departure range</p>
              <p className="text-lg font-semibold text-voltix-primary mt-0.5">{result.initialRangeKm} km</p>
            </div>
            <div className="p-3.5 rounded-xl bg-voltix-bg border border-voltix-border">
              <p className="text-[11px] text-voltix-dim">Driving time</p>
              <p className="text-lg font-semibold text-voltix-text mt-0.5">{result.estimatedDrivingTimeMinutes} min</p>
            </div>
            <div className="p-3.5 rounded-xl bg-voltix-bg border border-voltix-border">
              <p className="text-[11px] text-voltix-dim">Charging stops</p>
              <p
                className={`text-lg font-semibold mt-0.5 ${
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
                  : '0 needed'}
              </p>
            </div>
          </div>

          {result.warning && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] text-voltix-danger text-xs font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{result.warning}</span>
            </div>
          )}

          {result.recommendedStops.length > 0 ? (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold text-voltix-text uppercase tracking-wide">
                Recommended charging stops
              </h2>
              <div className="divide-y divide-voltix-border rounded-xl border border-voltix-border">
                {result.recommendedStops.map((stop, idx) => (
                  <div key={idx} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-voltix-primarySoft text-voltix-primary text-xs font-semibold flex items-center justify-center tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-semibold text-voltix-text">{stop.station.name}</span>
                        <span className="px-2 py-0.5 rounded-md bg-voltix-surface text-voltix-muted text-[11px] font-medium tabular-nums">
                          {stop.station.fastestKw} kW
                        </span>
                      </div>
                      <p className="text-xs text-voltix-dim mt-1 pl-7 tabular-nums">
                        {stop.distanceFromOriginKm} km from origin · arrive at {stop.batterySocOnArrival}% SOC
                      </p>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <p className="text-xs font-semibold text-voltix-warning flex items-center justify-end gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>+{stop.recommendedChargeDurationMins} min</span>
                      </p>
                      <p className="text-[11px] text-voltix-dim">Charge to {stop.chargeToSoc}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : !result.unreachable ? (
            <div className="p-3.5 rounded-xl bg-voltix-primarySoft text-voltix-primary text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Non-stop journey. Your current charge covers this route with safety buffer.</span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
