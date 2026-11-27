import React, { useState } from 'react';
import {
  Building2,
  Activity,
  Zap,
  DollarSign,
  PlugZap,
  AlertOctagon,
  AlertTriangle,
  Info,
  Download,
  FileSpreadsheet,
  BellRing,
  Star,
} from 'lucide-react';
import api from '../../../services/api';
import { DashboardAlert, DashboardKpis, PeriodicReport, ReportPeriod, StationPerformance } from '../../../types';
import { StatusBadge } from '../StatusBadge';

const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (n: number, dp = 1) => n.toLocaleString(undefined, { maximumFractionDigits: dp });

// ------------------------------------------------------------ KPI tiles ----

const Tile: React.FC<{ label: string; value: React.ReactNode; sub: React.ReactNode; icon: React.ReactNode }> = ({ label, value, sub, icon }) => (
  <div className="p-5 rounded-3xl bg-voltix-card border border-voltix-border space-y-1.5">
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-bold text-voltix-dim uppercase tracking-wide">{label}</span>
      {icon}
    </div>
    <p className="text-2xl sm:text-3xl font-black text-white tabular-nums">{value}</p>
    <p className="text-[11px] text-voltix-dim">{sub}</p>
  </div>
);

export const KpiGrid: React.FC<{ kpis: DashboardKpis }> = ({ kpis }) => (
  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
    <Tile
      label="Active stations"
      icon={<Building2 className="w-4 h-4 text-blue-400" />}
      value={<>{kpis.activeStations}<span className="text-sm text-voltix-dim font-bold"> / {kpis.totalStations}</span></>}
      sub={`${kpis.maintenanceStations} maintenance · ${kpis.offlineStations} offline`}
    />
    <Tile
      label="Live occupancy"
      icon={<Activity className="w-4 h-4 text-voltix-primary animate-pulse" />}
      value={`${kpis.occupancyRate}%`}
      sub={`${kpis.occupiedPlugs} of ${kpis.totalPlugs} plugs in use${kpis.outOfServicePlugs ? ` · ${kpis.outOfServicePlugs} out of service` : ''}`}
    />
    <Tile
      label="Charging now"
      icon={<PlugZap className="w-4 h-4 text-voltix-accent" />}
      value={kpis.activeSessions}
      sub={`${kpis.sessionsToday} sessions today`}
    />
    <Tile
      label="Energy delivered"
      icon={<Zap className="w-4 h-4 text-voltix-accent" />}
      value={<>{num(kpis.totalEnergyKwh)}<span className="text-sm text-voltix-dim font-bold"> kWh</span></>}
      sub={`${num(kpis.energyTodayKwh)} kWh today`}
    />
    <Tile
      label="Revenue"
      icon={<DollarSign className="w-4 h-4 text-amber-400" />}
      value={money(kpis.totalRevenue)}
      sub={`${money(kpis.revenueToday)} today · ${kpis.totalSessions} sessions`}
    />
  </div>
);

// --------------------------------------------------------------- Alerts ----

const SEVERITY = {
  critical: { Icon: AlertOctagon, label: 'Critical', cls: 'border-rose-500/40 bg-rose-500/5', ink: 'text-rose-400' },
  warning: { Icon: AlertTriangle, label: 'Warning', cls: 'border-amber-500/40 bg-amber-500/5', ink: 'text-amber-400' },
  info: { Icon: Info, label: 'Info', cls: 'border-blue-500/30 bg-blue-500/5', ink: 'text-blue-400' },
} as const;

const ALERT_TYPE_LABEL: Record<DashboardAlert['type'], string> = {
  OUTAGE: 'Outage',
  MAINTENANCE: 'Maintenance',
  CHARGER_FAULT: 'Charger fault',
  FULL_CAPACITY: 'Full capacity',
  SESSION_OVERRUN: 'Session overrun',
  LOW_RATING: 'Driver report',
};

export const AlertsPanel: React.FC<{ alerts: DashboardAlert[]; onOpenStation?: (stationId: string) => void }> = ({ alerts, onOpenStation }) => {
  const counts = { critical: 0, warning: 0, info: 0 };
  alerts.forEach((a) => counts[a.severity]++);

  return (
    <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
          <BellRing className="w-4 h-4 text-amber-400" /> Outages & incidents
        </h3>
        <div className="flex gap-2 text-[10px] font-bold uppercase">
          {(Object.keys(SEVERITY) as (keyof typeof SEVERITY)[]).map((s) => {
            const { Icon, label, ink } = SEVERITY[s];
            return (
              <span key={s} className={`inline-flex items-center gap-1 ${ink}`}>
                <Icon className="w-3 h-3" /> {counts[s]} {label}
              </span>
            );
          })}
        </div>
      </div>

      {alerts.length === 0 ? (
        <p className="text-xs text-emerald-400 py-4">✓ All stations operating normally.</p>
      ) : (
        <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {alerts.map((a) => {
            const { Icon, label, cls, ink } = SEVERITY[a.severity];
            return (
              <li key={a.id} className={`p-3 rounded-2xl border ${cls} flex items-start gap-2.5`}>
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${ink}`} aria-label={label} />
                <div className="flex-1 min-w-0 text-xs">
                  <p className="text-white font-bold">
                    {a.stationName} <span className="text-voltix-dim font-semibold">· {ALERT_TYPE_LABEL[a.type]}</span>
                  </p>
                  <p className="text-slate-300 break-words">{a.message}</p>
                </div>
                {onOpenStation && (
                  <button onClick={() => onOpenStation(a.stationId)} className="text-[11px] font-bold text-blue-400 hover:text-blue-300 shrink-0">
                    Resolve
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

// ------------------------------------------------ Performance summary ----

export const PerformanceTable: React.FC<{ rows: StationPerformance[] }> = ({ rows }) => {
  const totals = rows.reduce(
    (a, r) => ({ sessions: a.sessions + r.sessions, energy: a.energy + r.energyKwh, revenue: a.revenue + r.revenue }),
    { sessions: 0, energy: 0, revenue: 0 }
  );
  return (
    <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-3">
      <div>
        <h3 className="text-sm font-bold text-white">Station performance summary</h3>
        <p className="text-[11px] text-voltix-dim">Revenue and total energy delivered per station (cancelled sessions excluded)</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-voltix-dim border-b border-voltix-border">
              <th className="pb-2 text-left">Station</th>
              <th className="pb-2 text-left">Status</th>
              <th className="pb-2 pl-3 text-right">Sessions</th>
              <th className="pb-2 pl-3 text-right">Energy (kWh)</th>
              <th className="pb-2 pl-3 text-right">Avg kWh</th>
              <th className="pb-2 pl-3 text-right">Revenue</th>
              <th className="pb-2 pl-3 text-right">Share</th>
              <th className="pb-2 pl-3 text-right">Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-voltix-border/60">
            {rows.map((r) => (
              <tr key={r.stationId} className="hover:bg-voltix-cardHover">
                <td className="py-2.5 pr-2">
                  <p className="font-bold text-white">{r.name}</p>
                  <p className="text-[10px] text-voltix-dim">{r.city}</p>
                </td>
                <td className="py-2.5"><StatusBadge status={r.status} /></td>
                <td className="py-2.5 text-right tabular-nums text-slate-200">{r.sessions}</td>
                <td className="py-2.5 text-right tabular-nums text-slate-200">{num(r.energyKwh)}</td>
                <td className="py-2.5 text-right tabular-nums text-voltix-muted">{num(r.avgKwhPerSession)}</td>
                <td className="py-2.5 text-right tabular-nums font-bold text-white">{money(r.revenue)}</td>
                <td className="py-2.5 text-right tabular-nums text-voltix-muted">{r.revenueShare}%</td>
                <td className="py-2.5 text-right tabular-nums text-slate-200">
                  {r.avgRating !== null ? (
                    <span className="inline-flex items-center gap-0.5"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{r.avgRating}</span>
                  ) : (
                    <span className="text-voltix-dim">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t border-voltix-borderHighlight font-bold text-white">
                <td className="pt-2.5" colSpan={2}>Total</td>
                <td className="pt-2.5 text-right tabular-nums">{totals.sessions}</td>
                <td className="pt-2.5 text-right tabular-nums">{num(totals.energy)}</td>
                <td className="pt-2.5" />
                <td className="pt-2.5 text-right tabular-nums">{money(totals.revenue)}</td>
                <td className="pt-2.5" colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

// ------------------------------------------------------ Report export ----

const tzOffset = () => new Date().getTimezoneOffset();

export const ReportExport: React.FC = () => {
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [report, setReport] = useState<PeriodicReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const preview = async (p: ReportPeriod) => {
    setPeriod(p);
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/reports', { params: { period: p, tzOffset: tzOffset() } });
      setReport(res.data.report);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not load report');
    } finally {
      setLoading(false);
    }
  };

  const download = async () => {
    try {
      const res = await api.get('/admin/reports', { params: { period, format: 'csv', tzOffset: tzOffset() }, responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `voltix-${period}-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Export failed');
    }
  };

  React.useEffect(() => {
    preview('daily');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recent = report ? [...report.summary].reverse().filter((r) => r.sessions > 0).slice(0, 8) : [];

  return (
    <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-blue-400" /> Periodic reports
          </h3>
          <p className="text-[11px] text-voltix-dim">
            {period === 'daily' ? 'Last 30 days' : period === 'weekly' ? 'Last 12 weeks' : 'Last 12 months'} · per-station sessions, energy and revenue
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex p-0.5 rounded-xl bg-voltix-bg border border-voltix-border text-[11px] font-bold" role="group" aria-label="Report period">
            {(['daily', 'weekly', 'monthly'] as ReportPeriod[]).map((p) => (
              <button key={p} aria-pressed={period === p} onClick={() => preview(p)} className={`px-3 py-1 rounded-lg capitalize ${period === p ? 'bg-voltix-cardHover text-white' : 'text-voltix-dim hover:text-white'}`}>
                {p}
              </button>
            ))}
          </div>
          <button onClick={download} disabled={!report} className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-50">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-rose-400">{error}</p>}

      {report && (
        <>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              ['Sessions', report.totals.sessions.toString()],
              ['Energy', `${num(report.totals.energyKwh)} kWh`],
              ['Revenue', money(report.totals.revenue)],
            ].map(([k, v]) => (
              <div key={k} className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border">
                <p className="text-[10px] uppercase font-bold text-voltix-dim">{k}</p>
                <p className="text-sm font-black text-white tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          <table className={`w-full text-xs ${loading ? 'opacity-50' : ''}`}>
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-voltix-dim border-b border-voltix-border">
                <th className="pb-2 text-left">{period === 'monthly' ? 'Month' : period === 'weekly' ? 'Week of' : 'Day'}</th>
                <th className="pb-2 pl-3 text-right">Sessions</th>
                <th className="pb-2 pl-3 text-right">Energy (kWh)</th>
                <th className="pb-2 pl-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-voltix-border/60">
              {recent.map((r) => (
                <tr key={r.period}>
                  <td className="py-2 text-slate-200">{r.period}</td>
                  <td className="py-2 text-right tabular-nums text-slate-200">{r.sessions}</td>
                  <td className="py-2 text-right tabular-nums text-slate-200">{num(r.energyKwh)}</td>
                  <td className="py-2 text-right tabular-nums font-bold text-white">{money(r.revenue)}</td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr><td colSpan={4} className="py-4 text-center text-voltix-dim">No sessions in this period.</td></tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
};
