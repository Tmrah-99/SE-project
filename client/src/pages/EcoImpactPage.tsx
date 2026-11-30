import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';
import {
  Leaf,
  Zap,
  DollarSign,
  Car,
  CheckCircle2,
  Plus,
  Edit2,
  Trash2,
  Star,
  X,
  AlertCircle,
} from 'lucide-react';
import { ChargingSession, ConnectorType, Vehicle } from '../types';

const CONNECTOR_OPTIONS: { value: ConnectorType; label: string }[] = [
  { value: 'CCS2', label: 'CCS2 (DC Fast)' },
  { value: 'TESLA_SUPERCHARGER', label: 'Tesla Supercharger' },
  { value: 'TYPE_2', label: 'Type 2 (AC)' },
  { value: 'CHAdeMO', label: 'CHAdeMO (DC)' },
  { value: 'GB_T', label: 'GB/T (DC)' },
];

const emptyVehicleForm = () => ({
  make: '',
  model: '',
  year: String(new Date().getFullYear()),
  licensePlate: '',
  batteryKwh: '75',
  rangeKm: '480',
  connectorType: 'CCS2' as ConnectorType,
  isPrimary: false,
});

export const EcoImpactPage: React.FC = () => {
  const { stats, fetchProfile } = useAuthStore();
  const [sessions, setSessions] = useState<ChargingSession[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [form, setForm] = useState(emptyVehicleForm());
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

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

  const fetchVehicles = async () => {
    try {
      const res = await api.get('/vehicles');
      if (res.data.success) {
        setVehicles(res.data.vehicles);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchSessions();
    fetchVehicles();
  }, []);

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setForm({ ...emptyVehicleForm(), isPrimary: vehicles.length === 0 });
    setNotice(null);
    setFormOpen(true);
  };

  const openEditVehicle = (v: Vehicle) => {
    setEditingVehicle(v);
    setForm({
      make: v.make,
      model: v.model,
      year: v.year ? String(v.year) : '',
      licensePlate: v.licensePlate,
      batteryKwh: String(v.batteryKwh),
      rangeKm: String(v.rangeKm),
      connectorType: v.connectorType,
      isPrimary: v.isPrimary,
    });
    setNotice(null);
    setFormOpen(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        make: form.make,
        model: form.model,
        year: form.year ? Number(form.year) : null,
        licensePlate: form.licensePlate,
        batteryKwh: Number(form.batteryKwh),
        rangeKm: Number(form.rangeKm),
        connectorType: form.connectorType,
        isPrimary: form.isPrimary,
      };
      const res = editingVehicle
        ? await api.put(`/vehicles/${editingVehicle.id}`, payload)
        : await api.post('/vehicles', payload);

      if (res.data.success) {
        setFormOpen(false);
        setNotice({ kind: 'ok', text: res.data.message || 'Vehicle saved!' });
        await Promise.all([fetchVehicles(), fetchProfile()]);
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.errors?.[0]?.message ||
        err.response?.data?.message ||
        'Could not save vehicle.';
      setNotice({ kind: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimary = async (v: Vehicle) => {
    try {
      await api.put(`/vehicles/${v.id}`, { isPrimary: true });
      await Promise.all([fetchVehicles(), fetchProfile()]);
      setNotice({ kind: 'ok', text: `${v.make} ${v.model} set as primary vehicle.` });
    } catch {
      setNotice({ kind: 'error', text: 'Failed to update primary vehicle.' });
    }
  };

  const handleDeleteVehicle = async (v: Vehicle) => {
    if (!window.confirm(`Remove "${v.make} ${v.model}" (${v.licensePlate}) from your garage?`)) return;
    try {
      await api.delete(`/vehicles/${v.id}`);
      await Promise.all([fetchVehicles(), fetchProfile()]);
      setNotice({ kind: 'ok', text: 'Vehicle removed from garage.' });
    } catch {
      setNotice({ kind: 'error', text: 'Failed to delete vehicle.' });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          My Garage & Environmental Impact
        </h1>
        <p className="text-xs text-voltix-dim mt-1">
          Manage your registered electric vehicles, carbon footprint dividend, and charging receipts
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
            +{stats?.totalCo2SavedKg ?? 0} <span className="text-sm text-emerald-500">kg</span>
          </p>
          <p className="text-[11px] text-voltix-dim">Compared to typical petrol emissions</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-voltix-primary/20 text-voltix-primary flex items-center justify-center border border-voltix-primary/30">
            <Zap className="w-5 h-5 fill-voltix-primary" />
          </div>
          <span className="text-xs font-bold text-voltix-dim uppercase">Clean Energy Charged</span>
          <p className="text-3xl font-black text-white">
            {stats?.totalKwhCharged ?? 0} <span className="text-sm text-voltix-dim">kWh</span>
          </p>
          <p className="text-[11px] text-voltix-dim">Delivered across {stats?.totalSessions ?? 0} completed sessions</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-voltix-primary flex items-center justify-center border border-emerald-500/30">
            <span className="text-xl">🌳</span>
          </div>
          <span className="text-xs font-bold text-voltix-dim uppercase">Tree Equivalency</span>
          <p className="text-3xl font-black text-voltix-primary">
            {stats?.treesEquivalent ?? 0} <span className="text-sm text-voltix-dim">trees</span>
          </p>
          <p className="text-[11px] text-voltix-dim">Annual carbon absorption offset</p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
            <DollarSign className="w-5 h-5 text-amber-400" />
          </div>
          <span className="text-xs font-bold text-voltix-dim uppercase">Charging Expenditure</span>
          <p className="text-3xl font-black text-slate-100">
            ${(stats?.totalCost ?? 0).toFixed(2)}
          </p>
          <p className="text-[11px] text-voltix-dim">~60% cheaper than gasoline</p>
        </div>
      </div>

      {/* REGISTERED VEHICLES GARAGE (S1-05) */}
      <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-voltix-primary/20 text-voltix-primary flex items-center justify-center border border-voltix-primary/30">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">My Registered Vehicles ({vehicles.length})</h2>
              <p className="text-xs text-voltix-dim">
                Save vehicle details, license plates, battery specs, and compatible plug types
              </p>
            </div>
          </div>

          <button
            onClick={openAddVehicle}
            className="px-4 py-2.5 rounded-xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-extrabold uppercase tracking-wider shadow-glow-primary transition-all flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Vehicle</span>
          </button>
        </div>

        {notice && (
          <div
            className={`p-3 rounded-2xl border text-xs flex items-center gap-2 ${
              notice.kind === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {formOpen && (
          <form onSubmit={handleSaveVehicle} className="p-5 rounded-2xl bg-voltix-bg border border-voltix-borderHighlight space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {editingVehicle ? 'Edit Vehicle' : 'Register New EV'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)} className="text-voltix-dim hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Make *</span>
                <input
                  required
                  value={form.make}
                  onChange={(e) => setForm((f) => ({ ...f, make: e.target.value }))}
                  placeholder="e.g. Tesla"
                  className="w-full px-3 py-2 rounded-xl bg-voltix-card border border-voltix-border text-white focus:outline-none focus:border-voltix-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Model *</span>
                <input
                  required
                  value={form.model}
                  onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
                  placeholder="e.g. Model 3 Long Range"
                  className="w-full px-3 py-2 rounded-xl bg-voltix-card border border-voltix-border text-white focus:outline-none focus:border-voltix-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">License Plate *</span>
                <input
                  required
                  value={form.licensePlate}
                  onChange={(e) => setForm((f) => ({ ...f, licensePlate: e.target.value }))}
                  placeholder="e.g. KSA 4421"
                  className="w-full px-3 py-2 rounded-xl bg-voltix-card border border-voltix-border text-white uppercase focus:outline-none focus:border-voltix-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Battery (kWh) *</span>
                <input
                  required
                  type="number"
                  step="0.1"
                  min={10}
                  max={300}
                  value={form.batteryKwh}
                  onChange={(e) => setForm((f) => ({ ...f, batteryKwh: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-voltix-card border border-voltix-border text-white focus:outline-none focus:border-voltix-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Full Range (km) *</span>
                <input
                  required
                  type="number"
                  min={50}
                  max={1500}
                  value={form.rangeKm}
                  onChange={(e) => setForm((f) => ({ ...f, rangeKm: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-voltix-card border border-voltix-border text-white focus:outline-none focus:border-voltix-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Connector Type *</span>
                <select
                  value={form.connectorType}
                  onChange={(e) => setForm((f) => ({ ...f, connectorType: e.target.value as ConnectorType }))}
                  className="w-full px-3 py-2 rounded-xl bg-voltix-card border border-voltix-border text-white focus:outline-none focus:border-voltix-primary"
                >
                  {CONNECTOR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-voltix-dim uppercase text-[10px]">Model Year</span>
                <input
                  type="number"
                  min={2005}
                  max={2030}
                  value={form.year}
                  onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-voltix-card border border-voltix-border text-white focus:outline-none focus:border-voltix-primary"
                />
              </label>
              <label className="sm:col-span-2 flex items-center gap-2 pt-5 text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isPrimary}
                  onChange={(e) => setForm((f) => ({ ...f, isPrimary: e.target.checked }))}
                  className="accent-emerald-500"
                />
                <span>Set as primary vehicle (shown on home dashboard & route planner)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xl border border-voltix-border text-xs text-voltix-dim hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-bold disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingVehicle ? 'Update Vehicle' : 'Save Vehicle'}
              </button>
            </div>
          </form>
        )}

        {vehicles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className={`p-4 rounded-2xl bg-voltix-bg border transition-all space-y-3 ${
                  v.isPrimary ? 'border-voltix-primary/50' : 'border-voltix-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-white">
                        {v.make} {v.model} {v.year ? `(${v.year})` : ''}
                      </h3>
                      {v.isPrimary && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-voltix-primary/20 text-voltix-primary border border-voltix-primary/30">
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-voltix-dim mt-0.5">
                      Plate: <span className="text-slate-200 font-bold">{v.licensePlate}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {!v.isPrimary && (
                      <button
                        onClick={() => handleSetPrimary(v)}
                        title="Set as primary vehicle"
                        className="p-1.5 rounded-lg text-voltix-dim hover:text-amber-400 hover:bg-amber-500/10"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => openEditVehicle(v)}
                      title="Edit vehicle"
                      className="p-1.5 rounded-lg text-voltix-dim hover:text-emerald-400 hover:bg-emerald-500/10"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteVehicle(v)}
                      title="Remove vehicle"
                      className="p-1.5 rounded-lg text-voltix-dim hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded-lg bg-voltix-card border border-voltix-border text-slate-300 font-semibold">
                    {v.batteryKwh} kWh Battery
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-voltix-card border border-voltix-border text-slate-300 font-semibold">
                    {v.rangeKm} km Range
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-voltix-primary/10 border border-voltix-primary/30 text-voltix-primary font-bold">
                    {v.connectorType.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-voltix-bg border border-voltix-border text-center text-xs text-voltix-dim">
            No vehicles registered yet. Click <strong>Add Vehicle</strong> to save your EV details and plug compatibility.
          </div>
        )}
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
              {sessions.length > 0 ? (
                sessions.map((s) => (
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
                    <td className="py-3.5 font-bold text-slate-200">{s.kwhDelivered} kWh</td>
                    <td className="py-3.5 font-bold text-emerald-400">+{s.co2SavedKg} kg</td>
                    <td className="py-3.5 font-bold text-voltix-primary">${s.cost.toFixed(2)}</td>
                    <td className="py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === 'COMPLETED'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : s.status === 'CANCELLED'
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'bg-voltix-primary/20 text-voltix-primary animate-pulse'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-voltix-dim">
                    No charging sessions recorded yet. Plug in at any station on the map to start your first session!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
