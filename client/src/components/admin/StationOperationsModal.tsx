import React, { useEffect, useState } from 'react';
import {
  X,
  Wrench,
  Power,
  Clock,
  Gauge,
  DollarSign,
  Save,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import api from '../../services/api';
import { Station, WEEK_DAYS, WeekDay } from '../../types';
import { StatusBadge } from './StatusBadge';

interface StationOperationsModalProps {
  station: Station | null;
  onClose: () => void;
  onUpdated: (station: Station) => void;
}

type Tab = 'availability' | 'limits' | 'pricing';

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-voltix-bg border border-voltix-border text-xs text-voltix-text focus:outline-none focus:bg-white focus:border-voltix-primary';

export const StationOperationsModal: React.FC<StationOperationsModalProps> = ({
  station,
  onClose,
  onUpdated,
}) => {
  const [tab, setTab] = useState<Tab>('availability');
  const [current, setCurrent] = useState<Station | null>(station);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [is24Hours, setIs24Hours] = useState(true);
  const [openingTime, setOpeningTime] = useState('06:00');
  const [closingTime, setClosingTime] = useState('23:00');
  const [days, setDays] = useState<WeekDay[]>([...WEEK_DAYS]);
  const [maxConcurrent, setMaxConcurrent] = useState('');
  const [maxDuration, setMaxDuration] = useState('120');
  const [maxKwh, setMaxKwh] = useState('150');
  const [maintenanceReason, setMaintenanceReason] = useState('');

  const [flatPrice, setFlatPrice] = useState('');
  const [prices, setPrices] = useState<Record<string, string>>({});

  const hydrate = (s: Station) => {
    setCurrent(s);
    setIs24Hours(s.is24Hours);
    setOpeningTime(s.openingTime || '06:00');
    setClosingTime(s.closingTime || '23:00');
    setDays((s.operatingDays || WEEK_DAYS.join(',')).split(',').filter(Boolean) as WeekDay[]);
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
    run(() =>
      api.patch(`/stations/${current.id}/maintenance`, {
        enabled: !inMaintenance,
        reason: maintenanceReason || undefined,
      })
    );

  const saveSchedule = () =>
    run(() =>
      api.put(`/stations/${current.id}/operations`, {
        is24Hours,
        openingTime,
        closingTime,
        operatingDays: days,
      })
    );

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
      type="button"
      onClick={() => setTab(id)}
      className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
        tab === id
          ? 'bg-white text-voltix-text font-semibold shadow-surface-sm'
          : 'text-voltix-muted hover:text-voltix-text'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/35 flex items-start sm:items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-white border border-voltix-border rounded-2xl shadow-surface-lg p-6 space-y-5 my-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-voltix-text">Station operations</h2>
            <p className="text-xs text-voltix-dim flex items-center gap-2 mt-1">
              <span>{current.name}</span>
              <StatusBadge status={current.status} />
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg border border-voltix-border text-voltix-muted hover:text-voltix-text hover:bg-voltix-cardHover"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1 p-1 rounded-xl bg-voltix-surface border border-voltix-border">
          <TabButton id="availability" icon={<Power className="w-3.5 h-3.5" />} label="Availability & schedule" />
          <TabButton id="limits" icon={<Gauge className="w-3.5 h-3.5" />} label="Session limits" />
          <TabButton id="pricing" icon={<DollarSign className="w-3.5 h-3.5" />} label="Pricing" />
        </div>

        {notice && (
          <div
            className={`p-3 rounded-xl text-xs font-medium flex items-start gap-2 ${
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

        {tab === 'availability' && (
          <div className="space-y-5">
            <section
              className={`p-4 rounded-xl border space-y-3 ${
                inMaintenance
                  ? 'bg-[#FEF3C7]/60 border-[#FDE68A]'
                  : 'bg-voltix-bg border-voltix-border'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-voltix-text flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-voltix-warning" /> Maintenance mode
                  </p>
                  <p className="text-xs text-voltix-muted mt-0.5">
                    {inMaintenance
                      ? `Out of service since ${
                          current.maintenanceSince ? new Date(current.maintenanceSince).toLocaleString() : '—'
                        }. No new sessions can start.`
                      : current.status === 'OFFLINE'
                      ? 'Station is offline — return a charger to service or set active.'
                      : 'Station is active and accepting sessions.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={inMaintenance}
                  disabled={busy}
                  onClick={toggleMaintenance}
                  className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                    inMaintenance
                      ? 'bg-voltix-primary text-white hover:bg-voltix-primaryHover'
                      : 'bg-white border border-[#F59E0B] text-voltix-warning hover:bg-[#FEF3C7]'
                  }`}
                >
                  {inMaintenance ? 'Set active' : 'Set out of service'}
                </button>
              </div>
              <input
                value={maintenanceReason}
                onChange={(e) => setMaintenanceReason(e.target.value)}
                placeholder="Reason (e.g. Transformer inspection)"
                aria-label="Maintenance reason"
                className={inputCls}
              />
            </section>

            <section className="space-y-2">
              <p className="text-xs font-semibold text-voltix-text">Charger availability overrides</p>
              <div className="divide-y divide-voltix-border rounded-xl border border-voltix-border">
                {current.connectors.map((c) => {
                  const out = c.status === 'OUT_OF_SERVICE';
                  return (
                    <div key={c.id} className="p-3 flex flex-wrap items-center gap-3 text-xs">
                      <div className="flex-1 min-w-[140px]">
                        <p className="font-semibold text-voltix-text">
                          {c.type} · {c.powerKw} kW
                        </p>
                        <p className="text-[11px] text-voltix-dim tabular-nums">
                          {out ? 'Out of service' : `${c.availableCount} of ${c.totalCount} plugs free`}
                        </p>
                      </div>
                      {!out && (
                        <label className="flex items-center gap-1.5 text-xs text-voltix-muted">
                          Free plugs
                          <select
                            aria-label={`Free plugs for ${c.type}`}
                            value={c.availableCount}
                            disabled={busy}
                            onChange={(e) => overrideConnector(c.id, { availableCount: Number(e.target.value) })}
                            className="px-2 py-1 rounded-lg bg-voltix-bg border border-voltix-border text-voltix-text"
                          >
                            {Array.from({ length: c.totalCount + 1 }, (_, n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => overrideConnector(c.id, { status: out ? 'AVAILABLE' : 'OUT_OF_SERVICE' })}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium disabled:opacity-50 ${
                          out
                            ? 'border-[#BFE2D1] text-voltix-primary hover:bg-voltix-primarySoft'
                            : 'border-[#FECACA] text-voltix-danger hover:bg-[#FEE2E2]'
                        }`}
                      >
                        {out ? 'Return to service' : 'Mark out of service'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3 pt-3 border-t border-voltix-border">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-voltix-text flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-voltix-primary" /> Operating schedule
                </p>
                {current.isOpenNow !== undefined && (
                  <span
                    className={`text-xs font-semibold ${
                      current.isOpenNow ? 'text-voltix-primary' : 'text-voltix-danger'
                    }`}
                  >
                    {current.isOpenNow ? 'Open now' : 'Closed now'}
                  </span>
                )}
              </div>
              <label className="flex items-center gap-2 text-xs text-voltix-text">
                <input
                  type="checkbox"
                  checked={is24Hours}
                  onChange={(e) => setIs24Hours(e.target.checked)}
                  className="accent-[#0D7A52]"
                />
                Open 24 hours, 7 days a week
              </label>
              {!is24Hours && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs font-medium text-voltix-muted">
                      Opens
                      <input
                        type="time"
                        value={openingTime}
                        onChange={(e) => setOpeningTime(e.target.value)}
                        className={inputCls}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-voltix-muted">
                      Closes
                      <input
                        type="time"
                        value={closingTime}
                        onChange={(e) => setClosingTime(e.target.value)}
                        className={inputCls}
                      />
                    </label>
                  </div>
                  {closingTime < openingTime && (
                    <p className="text-xs text-voltix-dim">Overnight schedule: closes the next morning.</p>
                  )}
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Operating days">
                    {WEEK_DAYS.map((d) => {
                      const on = days.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                          className={`w-11 py-1.5 rounded-lg text-xs font-medium border ${
                            on
                              ? 'bg-voltix-primary border-voltix-primary text-white'
                              : 'bg-white border-voltix-border text-voltix-muted hover:text-voltix-text'
                          }`}
                        >
                          {d.charAt(0) + d.slice(1).toLowerCase()}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={saveSchedule}
                className="px-4 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" /> Save schedule
              </button>
            </section>
          </div>
        )}

        {tab === 'limits' && (
          <div className="space-y-4">
            <p className="text-xs text-voltix-muted">
              Thresholds are enforced when a driver starts or finishes a session. This station has {totalPlugs} plugs.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1 text-xs font-medium text-voltix-muted">
                Max concurrent sessions
                <input
                  type="number"
                  min={1}
                  max={totalPlugs}
                  value={maxConcurrent}
                  onChange={(e) => setMaxConcurrent(e.target.value)}
                  placeholder={`No limit (${totalPlugs})`}
                  className={inputCls}
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-voltix-muted">
                Max duration (min)
                <input
                  type="number"
                  min={10}
                  max={1440}
                  value={maxDuration}
                  onChange={(e) => setMaxDuration(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-voltix-muted">
                Max energy (kWh)
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={maxKwh}
                  onChange={(e) => setMaxKwh(e.target.value)}
                  className={inputCls}
                />
              </label>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={saveLimits}
              className="px-4 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> Save limits
            </button>
          </div>
        )}

        {tab === 'pricing' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-voltix-bg border border-voltix-border flex flex-wrap items-end gap-3">
              <label className="flex-1 min-w-[180px] space-y-1 text-xs font-medium text-voltix-muted">
                Flat tariff for all chargers ($ / kWh)
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={flatPrice}
                  onChange={(e) => setFlatPrice(e.target.value)}
                  placeholder="Leave empty for per-charger rates"
                  className={inputCls}
                />
              </label>
              {flatPrice !== '' && (
                <button
                  type="button"
                  onClick={() =>
                    setPrices(Object.fromEntries(current.connectors.map((c) => [c.id, flatPrice])))
                  }
                  className="px-3 py-2 rounded-lg border border-voltix-border bg-white text-xs font-medium text-voltix-text hover:bg-voltix-cardHover"
                >
                  Preview on all
                </button>
              )}
            </div>

            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="text-voltix-dim font-medium border-b border-voltix-border">
                  <th className="pb-2 text-left">Charger</th>
                  <th className="pb-2 text-right">Current</th>
                  <th className="pb-2 text-right">New / kWh</th>
                  <th className="pb-2 text-right">50 kWh est.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-voltix-border">
                {current.connectors.map((c) => {
                  const next = Number(prices[c.id] ?? c.pricePerKwh);
                  return (
                    <tr key={c.id}>
                      <td className="py-2.5 text-voltix-text font-medium">
                        {c.type} · {c.powerKw} kW
                      </td>
                      <td className="py-2.5 text-right text-voltix-muted">${c.pricePerKwh.toFixed(2)}</td>
                      <td className="py-2.5 text-right">
                        <input
                          aria-label={`New price for ${c.type}`}
                          type="number"
                          step="0.01"
                          min={0}
                          value={prices[c.id] ?? ''}
                          onChange={(e) => setPrices((p) => ({ ...p, [c.id]: e.target.value }))}
                          className="w-24 px-2 py-1 rounded-lg bg-voltix-bg border border-voltix-border text-voltix-text text-right focus:outline-none focus:bg-white focus:border-voltix-primary"
                        />
                      </td>
                      <td className="py-2.5 text-right font-medium text-voltix-text">${(next * 50).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-xs text-voltix-dim">
              New tariffs apply to future sessions; active sessions keep their starting rate.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={savePricing}
              className="px-4 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> Save tariffs
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
