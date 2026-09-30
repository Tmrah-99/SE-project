import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';
import {
  Leaf,
  Zap,
  DollarSign,
  Car,
  Clock,
  CheckCircle2,
  Calendar,
  Save,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { ChargingSession } from '../types';

export const EcoImpactPage: React.FC = () => {
  const { user, stats, fetchProfile, updateProfile } = useAuthStore();
  const [sessions, setSessions] = useState<ChargingSession[]>([]);
  const [carModel, setCarModel] = useState(user?.carModel || '');
  const [carBatteryKwh, setCarBatteryKwh] = useState(user?.carBatteryKwh || 75);
  const [carRangeKm, setCarRangeKm] = useState(user?.carRangeKm || 480);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchSessions();
  }, []);

  useEffect(() => {
    if (user) {
      setCarModel(user.carModel || '');
      setCarBatteryKwh(user.carBatteryKwh || 75);
      setCarRangeKm(user.carRangeKm || 480);
    }
  }, [user]);

  const fetchSessions = async () => {
    try {
      const res = await api.get('/sessions/history');
      if (res.data.success) {
        setSessions(res.data.sessions);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const ok = await updateProfile({
      carModel,
      carBatteryKwh: parseFloat(String(carBatteryKwh)),
      carRangeKm: parseFloat(String(carRangeKm)),
    });
    setIsSaving(false);
    if (ok) {
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          My Garage & Environmental Impact
        </h1>
        <p className="text-xs text-voltix-dim mt-1">
          Monitor your electric vehicle telemetry, carbon footprint dividend, and charging receipts
        </p>
      </div>

      {/* ECO IMPACT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
            <Leaf className="w-5 h-5 fill-emerald-400" />
          </div>
          <span className="text-xs font-bold text-voltix-dim uppercase">Total CO₂ Prevented</span>
          <p className="text-3xl font-black text-emerald-400">
            +{stats?.totalCo2SavedKg || 62.1} <span className="text-sm text-emerald-500">kg</span>
          </p>
          <p className="text-[11px] text-voltix-dim">Compared to typical petrol emissions</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-voltix-primary/20 text-voltix-primary flex items-center justify-center border border-voltix-primary/30">
            <Zap className="w-5 h-5 fill-voltix-primary" />
          </div>
          <span className="text-xs font-bold text-voltix-dim uppercase">Clean Energy Charged</span>
          <p className="text-3xl font-black text-white">
            {stats?.totalKwhCharged || 138.2} <span className="text-sm text-voltix-dim">kWh</span>
          </p>
          <p className="text-[11px] text-voltix-dim">Delivered across {stats?.totalSessions || 3} sessions</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-voltix-primary flex items-center justify-center border border-emerald-500/30">
            <span className="text-xl">🌳</span>
          </div>
          <span className="text-xs font-bold text-voltix-dim uppercase">Tree Equivalency</span>
          <p className="text-3xl font-black text-voltix-primary">
            {stats?.treesEquivalent || 3.0} <span className="text-sm text-voltix-dim">trees</span>
          </p>
          <p className="text-[11px] text-voltix-dim">Annual carbon absorption offset</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
            <DollarSign className="w-5 h-5 text-amber-400" />
          </div>
          <span className="text-xs font-bold text-voltix-dim uppercase">Charging Expenditure</span>
          <p className="text-3xl font-black text-slate-100">
            ${stats?.totalCost || 44.22}
          </p>
          <p className="text-[11px] text-voltix-dim">~60% cheaper than gasoline</p>
        </div>
      </div>

      {/* VEHICLE PROFILE CONFIGURATOR */}
      <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-voltix-primary/20 text-voltix-primary flex items-center justify-center border border-voltix-primary/30">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Vehicle Specifications</h2>
              <p className="text-xs text-voltix-dim">Used for route battery estimates and compatible charger matching</p>
            </div>
          </div>
          {saveSuccess && (
            <span className="text-xs font-bold text-emerald-400 flex items-center space-x-1 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" />
              <span>Specs Saved!</span>
            </span>
          )}
        </div>

        <form onSubmit={handleUpdateVehicle} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-voltix-dim uppercase">Vehicle Make & Model</label>
            <input
              type="text"
              value={carModel}
              onChange={(e) => setCarModel(e.target.value)}
              placeholder="e.g. Tesla Model 3 Long Range"
              className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-voltix-primary font-medium"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-voltix-dim uppercase">Battery Capacity (kWh)</label>
            <input
              type="number"
              step="0.1"
              value={carBatteryKwh}
              onChange={(e) => setCarBatteryKwh(parseFloat(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-voltix-primary font-medium"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-voltix-dim uppercase">Full Range (km)</label>
            <input
              type="number"
              value={carRangeKm}
              onChange={(e) => setCarRangeKm(parseFloat(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-voltix-primary font-medium"
            />
          </div>

          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-bold shadow-glow-primary transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Updating...' : 'Save Vehicle Parameters'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* CHARGING SESSIONS HISTORY TABLE */}
      <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Charging Session Ledger</h2>
            <p className="text-xs text-voltix-dim">Complete verified records of your public charging sessions</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-voltix-border text-voltix-dim uppercase text-[10px] tracking-wider">
                <th className="pb-3">Station & Location</th>
                <th className="pb-3">Plug Type</th>
                <th className="pb-3">Energy Delivered</th>
                <th className="pb-3">CO₂ Prevented</th>
                <th className="pb-3">Invoice Total</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-voltix-border/60">
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-voltix-cardHover transition-colors">
                  <td className="py-3.5">
                    <p className="font-bold text-white">{s.station?.name || 'Voltix Supercharger'}</p>
                    <p className="text-[11px] text-voltix-dim">{s.station?.address}</p>
                  </td>
                  <td className="py-3.5">
                    <span className="px-2 py-0.5 rounded-md bg-voltix-bg border border-voltix-border text-[10px] font-medium text-slate-300">
                      {s.connector?.type || 'CCS2'} • {s.chargingPowerKw || 150}kW
                    </span>
                  </td>
                  <td className="py-3.5 font-bold text-slate-200">
                    {s.kwhDelivered} kWh
                  </td>
                  <td className="py-3.5 font-bold text-emerald-400">
                    +{s.co2SavedKg} kg
                  </td>
                  <td className="py-3.5 font-bold text-voltix-primary">
                    ${s.cost}
                  </td>
                  <td className="py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'COMPLETED'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-voltix-primary/20 text-voltix-primary animate-pulse'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
