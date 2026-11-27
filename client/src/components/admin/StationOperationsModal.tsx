import React, { useEffect, useState } from 'react';
import { X, SlidersHorizontal, Wrench, Power, Clock, Gauge, DollarSign, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { Station, WEEK_DAYS, WeekDay } from '../../types';
import { StatusBadge } from './StatusBadge';

interface StationOperationsModalProps {
  station: Station | null;
  onClose: () => void;
  onUpdated: (station: Station) => void;
}

type Tab = 'availability' | 'limits' | 'pricing';

const inputCls = 'w-full px-3 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-blue-500';

export const StationOperationsModal: React.FC<StationOperationsModalProps> = ({ station, onClose, onUpdated }) => {
  const [tab, setTab] = useState<Tab>('availability');
  const [current, setCurrent] = useState<Station | null>(station);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Schedule & limits
  const [is24Hours, setIs24Hours] = useState(true);
  const [openingTime, setOpeningTime] = useState('06:00');
  const [closingTime, setClosingTime] = useState('23:00');
  const [days, setDays] = useState<WeekDay[]>([...WEEK_DAYS]);
  const [maxConcurrent, setMaxConcurrent] = useState('');
  const [maxDuration, setMaxDuration] = useState('120');
  const [maxKwh, setMaxKwh] = useState('150');
  const [maintenanceReason, setMaintenanceReason] = useState('');

  // Pricing
  const [flatPrice, setFlatPrice] = useState('');
  const [prices, setPrices] = useState<Record<string, string>>({});

  const hydrate = (s: Station) => {
    setCurrent(s);
    setIs24Hours(s.is24Hours);
    setOpeningTime(s.openingTime || '06:00');
    setClosingTime(s.closingTime || '23:00');
    setDays(((s.operatingDays || WEEK_DAYS.join(',')).split(',').filter(Boolean) as WeekDay[]));
    setMaxConcurrent(s.maxConcurrentSessions == null ? '' : String(s.maxConcurrentSessions));
    setMaxDuration(String(s.maxSessionDurationMins ?? 120));
    setMaxKwh(String(s.maxKwhPerSession ?? 150));
    setMaintenanceReason(s.maintenanceReason || '');
    setPrices(Object.fromEntries(s.connectors.map((c) => [c.id, String(c.pricePerKwh)])));
    setFlatPrice('');
  };

  useEffect(() => {
    if (station) {
      hydrate(station);
      setTab('availability');
      setNotice(null);
    }
  }, [station]);

  if (!station || !current) return null;

  const run = async (fn: () => Promise<any>) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fn();
      if (res.data.station) {
        hydrate(res.data.station);
        onUpdated(res.data.station);
      }
      setNotice({ kind: 'ok', text: res.data.message || 'Saved.' });
    } catch (err: any) {
      setNotice({ kind: 'error', text: err.response?.data?.message || 'Request failed' });
    } finally {
      setBusy(false);
    }
  };

  const inMaintenance = current.status === 'MAINTENANCE';

  const toggleMaintenance = () =>
    run(() => api.patch(`/stations/${current.id}/maintenance`, { enabled: !inMaintenance, reason: maintenanceReason || undefined }));

  const saveSchedule = () =>
    run(() => api.put(`/stations/${current.id}/operations`, { is24Hours, openingTime, closingTime, operatingDays: days }));

  const saveLimits = () =>
    run(() =>
      api.put(`/stations/${current.id}/operations`, {
        maxConcurrentSessions: maxConcurrent === '' ? null : Number(maxConcurrent),
        maxSessionDurationMins: Number(maxDuration),
        maxKwhPerSession: Number(maxKwh),
      })
    );

  const overrideConnector = (connectorId: string, body: { status?: string; availableCount?: number }) =>
    run(() => api.patch(`/stations/${current.id}/connectors/${connectorId}/availability`, body));

  const savePricing = () =>
    run(() =>
      api.put(`/stations/${current.id}/pricing`, {
        ...(flatPrice !== '' && { flatPricePerKwh: Number(flatPrice) }),
        connectors: current.connectors
          .filter((c) => prices[c.id] !== undefined && Number(prices[c.id]) !== c.pricePerKwh)
          .map((c) => ({ id: c.id, pricePerKwh: Number(prices[c.id]) })),
      })
    );

  const totalPlugs = current.connectors.reduce((a, c) => a + c.totalCount, 0);

  const TabButton: React.FC<{ id: Tab; icon: React.ReactNode; label: string }> = ({ id, icon, label }) => (
    <button
      onClick={() => setTab(id)}
      className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
        tab === id ? 'bg-blue-600 text-white' : 'text-voltix-muted hover:text-white hover:bg-voltix-bg'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-start sm:items-center justify-center p-3 sm:p-6">
      <div className="relative w-full max-w-2xl bg-voltix-card border border-voltix-border rounded-3xl shadow-glow-card p-6 sm:p-8 space-y-5 my-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white tracking-tight">Station Operations</h2>
              <p className="text-xs text-voltix-dim flex items-center gap-2">
                {current.name} <StatusBadge status={current.status} />
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full bg-voltix-bg text-voltix-muted hover:text-white flex items-center justify-center border border-voltix-border">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1 p-1 rounded-2xl bg-voltix-bg/60 border border-voltix-border">
          <TabButton id="availability" icon={<Power className="w-3.5 h-3.5" />} label="Availability & schedule" />
          <TabButton id="limits" icon={<Gauge className="w-3.5 h-3.5" />} label="Session limits" />
          <TabButton id="pricing" icon={<DollarSign className="w-3.5 h-3.5" />} label="Pricing" />
        </div>

        {notice && (
          <div className={`p-3 rounded-2xl border text-xs flex items-start gap-2 ${notice.kind === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
            {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {tab === 'availability' && (
          <div className="space-y-5">
            {/* Maintenance mode toggle */}
            <section className={`p-4 rounded-2xl border space-y-3 ${inMaintenance ? 'bg-amber-500/5 border-amber-500/30' : 'bg-voltix-bg border-voltix-border'}`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-amber-400" /> Maintenance mode
                  </p>
                  <p className="text-[11px] text-voltix-dim">
                    {inMaintenance
                      ? `Out of service since ${current.maintenanceSince ? new Date(current.maintenanceSince).toLocaleString() : '—'}. No new sessions can start.`
                      : current.status === 'OFFLINE'
                      ? 'Station is offline — no sessions can start. Return a charger to service or set the station active.'
                      : 'Station is active and accepting charging sessions.'}
                  </p>
                </div>
                <button
                  role="switch"
                  aria-checked={inMaintenance}
                  disabled={busy}
                  onClick={toggleMaintenance}
                  className={`shrink-0 px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wide border transition-colors disabled:opacity-50 ${
                    inMaintenance ? 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500' : 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
                  }`}
                >
                  {inMaintenance ? 'Set Active' : 'Set Out of Service'}
                </button>
              </div>
              <input value={maintenanceReason} onChange={(e) => setMaintenanceReason(e.target.value)} placeholder="Reason (e.g. Transformer inspection)" aria-label="Maintenance reason" className={inputCls} />
            </section>

            {/* Per-charger availability overrides */}
            <section className="space-y-2">
              <p className="text-xs font-bold text-voltix-dim uppercase">Charger availability overrides</p>
              {current.connectors.map((c) => {
                const out = c.status === 'OUT_OF_SERVICE';
                return (
                  <div key={c.id} className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-wrap items-center gap-3 text-xs">
                    <div className="flex-1 min-w-[140px]">
                      <p className="font-bold text-white">{c.type} · {c.powerKw} kW</p>
                      <p className="text-[11px] text-voltix-dim">{out ? 'Out of service' : `${c.availableCount} of ${c.totalCount} plugs free`}</p>
                    </div>
                    {!out && (
                      <label className="flex items-center gap-1.5 text-[11px] text-voltix-muted">
                        Free plugs
                        <select
                          aria-label={`Free plugs for ${c.type}`}
                          value={c.availableCount}
                          disabled={busy}
                          onChange={(e) => overrideConnector(c.id, { availableCount: Number(e.target.value) })}
                          className="px-2 py-1 rounded-lg bg-voltix-card border border-voltix-border text-white"
                        >
                          {Array.from({ length: c.totalCount + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </label>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => overrideConnector(c.id, { status: out ? 'AVAILABLE' : 'OUT_OF_SERVICE' })}
                      className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold disabled:opacity-50 ${
                        out ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10' : 'border-rose-500/40 text-rose-300 hover:bg-rose-500/10'
                      }`}
                    >
                      {out ? 'Return to service' : 'Mark out of service'}
                    </button>
                  </div>
                );
              })}
            </section>

            {/* Operating schedule */}
            <section className="space-y-3 pt-3 border-t border-voltix-border">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-voltix-dim uppercase flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Operating schedule</p>
                {current.isOpenNow !== undefined && (
                  <span className={`text-[10px] font-bold uppercase ${current.isOpenNow ? 'text-emerald-400' : 'text-rose-400'}`}>{current.isOpenNow ? '● Open now' : '● Closed now'}</span>
                )}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-200">
                <input type="checkbox" checked={is24Hours} onChange={(e) => setIs24Hours(e.target.checked)} className="accent-blue-500" />
                Open 24 hours, 7 days a week
              </label>
              {!is24Hours && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-[11px] text-voltix-dim font-bold uppercase">
                      Opens
                      <input type="time" value={openingTime} onChange={(e) => setOpeningTime(e.target.value)} className={inputCls} />
                    </label>
                    <label className="space-y-1 text-[11px] text-voltix-dim font-bold uppercase">
                      Closes
                      <input type="time" value={closingTime} onChange={(e) => setClosingTime(e.target.value)} className={inputCls} />
                    </label>
                  </div>
                  {closingTime < openingTime && <p className="text-[11px] text-voltix-dim">Overnight schedule: closes the next morning.</p>}
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Operating days">
                    {WEEK_DAYS.map((d) => {
                      const on = days.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                          className={`w-11 py-1.5 rounded-lg text-[11px] font-bold border ${on ? 'bg-blue-600 border-blue-500 text-white' : 'border-voltix-border text-voltix-dim hover:text-white'}`}
                        >
                          {d.charAt(0) + d.slice(1).toLowerCase()}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              <button disabled={busy} onClick={saveSchedule} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
                <Save className="w-3.5 h-3.5" /> Save schedule
              </button>
            </section>
          </div>
        )}

        {tab === 'limits' && (
          <div className="space-y-4">
            <p className="text-[11px] text-voltix-dim">
              Thresholds are enforced when a driver starts or finishes a session. This station has {totalPlugs} plugs.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1 text-[11px] text-voltix-dim font-bold uppercase">
                Max concurrent sessions
                <input type="number" min={1} max={totalPlugs} value={maxConcurrent} onChange={(e) => setMaxConcurrent(e.target.value)} placeholder={`No limit (${totalPlugs})`} className={inputCls} />
              </label>
              <label className="space-y-1 text-[11px] text-voltix-dim font-bold uppercase">
                Max session duration (min)
                <input type="number" min={10} max={1440} value={maxDuration} onChange={(e) => setMaxDuration(e.target.value)} className={inputCls} />
              </label>
              <label className="space-y-1 text-[11px] text-voltix-dim font-bold uppercase">
                Max energy per session (kWh)
                <input type="number" min={1} max={1000} value={maxKwh} onChange={(e) => setMaxKwh(e.target.value)} className={inputCls} />
              </label>
            </div>
            <button disabled={busy} onClick={saveLimits} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
              <Save className="w-3.5 h-3.5" /> Save limits
            </button>
          </div>
        )}

        {tab === 'pricing' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-wrap items-end gap-3">
              <label className="flex-1 min-w-[180px] space-y-1 text-[11px] text-voltix-dim font-bold uppercase">
                Flat tariff for all chargers ($ / kWh)
                <input type="number" step="0.01" min={0} value={flatPrice} onChange={(e) => setFlatPrice(e.target.value)} placeholder="Leave empty to keep per-charger prices" className={inputCls} />
              </label>
              {flatPrice !== '' && (
                <button type="button" onClick={() => setPrices(Object.fromEntries(current.connectors.map((c) => [c.id, flatPrice])))} className="px-3 py-2 rounded-xl border border-voltix-border text-xs text-slate-300 hover:text-white">
                  Preview on all
                </button>
              )}
            </div>

            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-voltix-dim border-b border-voltix-border">
                  <th className="pb-2 text-left">Charger</th>
                  <th className="pb-2 text-right">Current</th>
                  <th className="pb-2 text-right">New price / kWh</th>
                  <th className="pb-2 text-right">50 kWh charge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-voltix-border/60">
                {current.connectors.map((c) => {
                  const next = Number(prices[c.id] ?? c.pricePerKwh);
                  return (
                    <tr key={c.id}>
                      <td className="py-2.5 text-white font-bold">{c.type} · {c.powerKw} kW</td>
                      <td className="py-2.5 text-right text-voltix-muted tabular-nums">${c.pricePerKwh.toFixed(2)}</td>
                      <td className="py-2.5 text-right">
                        <input
                          aria-label={`New price for ${c.type}`}
                          type="number"
                          step="0.01"
                          min={0}
                          value={prices[c.id] ?? ''}
                          onChange={(e) => setPrices((p) => ({ ...p, [c.id]: e.target.value }))}
                          className="w-24 px-2 py-1 rounded-lg bg-voltix-bg border border-voltix-border text-white text-right"
                        />
                      </td>
                      <td className="py-2.5 text-right text-slate-200 tabular-nums">${(next * 50).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-[11px] text-voltix-dim">New tariffs apply to sessions started after saving; active sessions keep the price they started with.</p>
            <button disabled={busy} onClick={savePricing} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
              <Save className="w-3.5 h-3.5" /> Save tariffs
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
