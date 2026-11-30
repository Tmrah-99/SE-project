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
  Trees,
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

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text focus:outline-none focus:bg-white focus:border-voltix-primary';

export const EcoImpactPage: React.FC = () => {
  const { user, stats, fetchProfile } = useAuthStore();
  const [sessions, setSessions] = useState<ChargingSession[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [form, setForm] = useState(emptyVehicleForm());
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const fetchSessions = async () => {
    try {
      const res = await api.get('/sessions/history');
      if (res.data.success) setSessions(res.data.sessions);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchVehicles = async () => {
    try {
      const res = await api.get('/vehicles');
      if (res.data.success) setVehicles(res.data.vehicles);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    setLoadingData(true);
    Promise.all([fetchProfile(), fetchSessions(), fetchVehicles()]).finally(() => {
      if (active) setLoadingData(false);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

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
        setNotice({ kind: 'ok', text: res.data.message || 'Vehicle saved' });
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-voltix-text tracking-tight">My garage</h1>
        <p className="text-sm text-voltix-muted mt-1">
          Registered vehicles, charging history, and environmental impact.
        </p>
      </div>

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="p-4 rounded-xl bg-white border border-voltix-border">
          <div className="flex items-center justify-between text-xs text-voltix-dim">
            <span>Energy charged</span>
            <Zap className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-2xl font-semibold text-voltix-text mt-1.5">
            {stats?.totalKwhCharged ?? 0} <span className="text-xs font-normal text-voltix-dim">kWh</span>
          </p>
          <p className="text-[11px] text-voltix-dim mt-0.5">
            {stats?.totalSessions ?? 0} completed {(stats?.totalSessions ?? 0) === 1 ? 'session' : 'sessions'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-voltix-border">
          <div className="flex items-center justify-between text-xs text-voltix-dim">
            <span>CO₂ avoided</span>
            <Leaf className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-2xl font-semibold text-voltix-primary mt-1.5">
            +{stats?.totalCo2SavedKg ?? 0} <span className="text-xs font-normal text-voltix-dim">kg</span>
          </p>
          <p className="text-[11px] text-voltix-dim mt-0.5">vs. petrol equivalent</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-voltix-border">
          <div className="flex items-center justify-between text-xs text-voltix-dim">
            <span>Tree equivalent</span>
            <Trees className="w-4 h-4 text-voltix-primary" />
          </div>
          <p className="text-2xl font-semibold text-voltix-text mt-1.5">
            {stats?.treesEquivalent ?? 0}{' '}
            <span className="text-xs font-normal text-voltix-dim">
              {(stats?.treesEquivalent ?? 0) === 1 ? 'tree/yr' : 'trees/yr'}
            </span>
          </p>
          <p className="text-[11px] text-voltix-dim mt-0.5">Annual absorption offset</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-voltix-border">
          <div className="flex items-center justify-between text-xs text-voltix-dim">
            <span>Total spend</span>
            <DollarSign className="w-4 h-4 text-voltix-dim" />
          </div>
          <p className="text-2xl font-semibold text-voltix-text mt-1.5">
            ${(stats?.totalCost ?? 0).toFixed(2)}
          </p>
          <p className="text-[11px] text-voltix-dim mt-0.5">All completed invoices</p>
        </div>
      </div>

      {/* Registered Vehicles */}
      <section className="p-6 rounded-2xl bg-white border border-voltix-border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Car className="w-4 h-4 text-voltix-primary" />
            <h2 className="text-base font-semibold text-voltix-text">
              Registered vehicles ({vehicles.length})
            </h2>
          </div>

          <button
            type="button"
            onClick={openAddVehicle}
            className="px-3.5 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add vehicle</span>
          </button>
        </div>

        {notice && (
          <div
            className={`px-3.5 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2 ${
              notice.kind === 'ok'
                ? 'bg-voltix-primarySoft text-voltix-primary'
                : 'bg-[#FEE2E2] text-voltix-danger'
            }`}
          >
            {notice.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {formOpen && (
          <form onSubmit={handleSaveVehicle} className="p-4 rounded-xl bg-voltix-bg border border-voltix-border space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-voltix-text">
                {editingVehicle ? 'Edit vehicle' : 'Add vehicle'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close vehicle form"
                className="p-1 text-voltix-dim hover:text-voltix-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-voltix-muted">Make *</span>
                <input
                  required
                  value={form.make}
                  onChange={(e) => setForm((f) => ({ ...f, make: e.target.value }))}
                  placeholder="Tesla"
                  className={inputCls}
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-voltix-muted">Model *</span>
                <input
                  required
                  value={form.model}
                  onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
                  placeholder="Model 3 Long Range"
                  className={inputCls}
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-voltix-muted">License plate *</span>
                <input
                  required
                  value={form.licensePlate}
                  onChange={(e) => setForm((f) => ({ ...f, licensePlate: e.target.value }))}
                  placeholder="KSA 4421"
                  className={`${inputCls} uppercase`}
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-voltix-muted">Battery (kWh) *</span>
                <input
                  required
                  type="number"
                  step="0.1"
                  min={10}
                  max={300}
                  value={form.batteryKwh}
                  onChange={(e) => setForm((f) => ({ ...f, batteryKwh: e.target.value }))}
                  className={inputCls}
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-voltix-muted">Full range (km) *</span>
                <input
                  required
                  type="number"
                  min={50}
                  max={1500}
                  value={form.rangeKm}
                  onChange={(e) => setForm((f) => ({ ...f, rangeKm: e.target.value }))}
                  className={inputCls}
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-voltix-muted">Connector *</span>
                <select
                  value={form.connectorType}
                  onChange={(e) => setForm((f) => ({ ...f, connectorType: e.target.value as ConnectorType }))}
                  className={inputCls}
                >
                  {CONNECTOR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-voltix-muted">Year</span>
                <input
                  type="number"
                  min={2005}
                  max={2030}
                  value={form.year}
                  onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                  className={inputCls}
                />
              </label>
              <label className="sm:col-span-2 flex items-center gap-2 pt-5 text-voltix-text">
                <input
                  type="checkbox"
                  checked={form.isPrimary}
                  onChange={(e) => setForm((f) => ({ ...f, isPrimary: e.target.checked }))}
                  className="accent-[#0D7A52]"
                />
                <span>Set as primary vehicle</span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-voltix-border bg-white text-xs font-medium text-voltix-muted hover:text-voltix-text"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingVehicle ? 'Update' : 'Save vehicle'}
              </button>
            </div>
          </form>
        )}

        {loadingData ? (
          <div className="space-y-2.5 animate-pulse">
            <div className="h-16 rounded-xl bg-voltix-surface" />
            <div className="h-16 rounded-xl bg-voltix-surface" />
          </div>
        ) : vehicles.length > 0 ? (
          <div className="divide-y divide-voltix-border rounded-xl border border-voltix-border">
            {vehicles.map((v) => (
              <div key={v.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-voltix-text">
                      {v.make} {v.model} {v.year ? `(${v.year})` : ''}
                    </span>
                    {v.isPrimary && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-voltix-primarySoft text-voltix-primary">
                        Primary
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-voltix-dim tabular-nums">
                    Plate <strong className="text-voltix-text">{v.licensePlate}</strong> · {v.batteryKwh} kWh · {v.rangeKm} km ·{' '}
                    <span className="text-voltix-primary font-medium">{v.connectorType.replace('_', ' ')}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {!v.isPrimary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(v)}
                      title="Set as primary"
                      className="p-1.5 rounded-lg text-voltix-dim hover:text-voltix-warning hover:bg-[#FEF3C7]"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditVehicle(v)}
                    title="Edit vehicle"
                    className="p-1.5 rounded-lg text-voltix-dim hover:text-voltix-primary hover:bg-voltix-primarySoft"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteVehicle(v)}
                    title="Remove vehicle"
                    className="p-1.5 rounded-lg text-voltix-dim hover:text-voltix-danger hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-voltix-dim py-4">
            No vehicles added yet. Register your EV to track license plate and plug compatibility.
          </p>
        )}
      </section>

      {/* Charging History Table */}
      <section className="p-6 rounded-2xl bg-white border border-voltix-border space-y-4">
        <h2 className="text-base font-semibold text-voltix-text">Charging history</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-voltix-border text-voltix-dim font-medium">
                <th className="pb-2.5 pr-4">Station</th>
                <th className="pb-2.5 pr-4">Plug</th>
                <th className="pb-2.5 pr-4 text-right">Energy</th>
                <th className="pb-2.5 pr-4 text-right">CO₂ avoided</th>
                <th className="pb-2.5 pr-4 text-right">Total</th>
                <th className="pb-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-voltix-border tabular-nums">
              {loadingData ? (
                <tr>
                  <td colSpan={6} className="py-6">
                    <div className="space-y-2 animate-pulse">
                      <div className="h-4 w-2/3 rounded bg-voltix-surface" />
                      <div className="h-4 w-1/2 rounded bg-voltix-surface" />
                    </div>
                  </td>
                </tr>
              ) : sessions.length > 0 ? (
                sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-voltix-cardHover/60">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-voltix-text">{s.station?.name || 'Charging Station'}</p>
                      <p className="text-[11px] text-voltix-dim">{s.station?.address}</p>
                    </td>
                    <td className="py-3 pr-4 text-voltix-muted">
                      {s.connector?.type || 'CCS2'} · {s.chargingPowerKw || 150} kW
                    </td>
                    <td className="py-3 pr-4 text-right font-medium text-voltix-text">{s.kwhDelivered} kWh</td>
                    <td className="py-3 pr-4 text-right font-medium text-voltix-primary">+{s.co2SavedKg} kg</td>
                    <td className="py-3 pr-4 text-right font-semibold text-voltix-text">${s.cost.toFixed(2)}</td>
                    <td className="py-3 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          s.status === 'COMPLETED'
                            ? 'bg-voltix-primarySoft text-voltix-primary'
                            : s.status === 'CANCELLED'
                            ? 'bg-[#FEE2E2] text-voltix-danger'
                            : 'bg-[#EFF6FF] text-voltix-accent'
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
                    No charging sessions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
