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
  CheckCircle2,
} from 'lucide-react';
import api from '../../../services/api';
import {
  DashboardAlert,
  DashboardKpis,
  PeriodicReport,
  ReportPeriod,
  StationPerformance,
} from '../../../types';
import { StatusBadge } from '../StatusBadge';

const money = (n: number) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (n: number, dp = 1) => n.toLocaleString(undefined, { maximumFractionDigits: dp });

const Tile: React.FC<{
  label: string;
  value: React.ReactNode;
  sub: React.ReactNode;
  icon: React.ReactNode;
}> = ({ label, value, sub, icon }) => (
  <div className="p-4 rounded-xl bg-white border border-voltix-border space-y-1">
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-voltix-dim">{label}</span>
      {icon}
    </div>
    <p className="text-2xl font-semibold text-voltix-text tabular-nums">{value}</p>
    <p className="text-[11px] text-voltix-dim">{sub}</p>
  </div>
);

export const KpiGrid: React.FC<{ kpis: DashboardKpis }> = ({ kpis }) => (
  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
    <Tile
      label="Active stations"
      icon={<Building2 className="w-4 h-4 text-voltix-primary" />}
      value={
        <>
          {kpis.activeStations}
          <span className="text-sm text-voltix-dim font-normal"> / {kpis.totalStations}</span>
        </>
      }
      sub={`${kpis.maintenanceStations} maintenance · ${kpis.offlineStations} offline`}
    />
    <Tile
      label="Live occupancy"
      icon={<Activity className="w-4 h-4 text-voltix-primary" />}
      value={`${kpis.occupancyRate}%`}
      sub={`${kpis.occupiedPlugs} of ${kpis.totalPlugs} plugs in use${
        kpis.outOfServicePlugs ? ` · ${kpis.outOfServicePlugs} out` : ''
      }`}
    />
    <Tile
      label="Charging now"
      icon={<PlugZap className="w-4 h-4 text-voltix-primary" />}
      value={kpis.activeSessions}
      sub={`${kpis.sessionsToday} sessions today`}
    />
    <Tile
      label="Energy delivered"
      icon={<Zap className="w-4 h-4 text-voltix-primary" />}
      value={
        <>
          {num(kpis.totalEnergyKwh)}
          <span className="text-sm text-voltix-dim font-normal"> kWh</span>
        </>
      }
      sub={`${num(kpis.energyTodayKwh)} kWh today`}
    />
    <Tile
      label="Revenue"
      icon={<DollarSign className="w-4 h-4 text-voltix-primary" />}
      value={money(kpis.totalRevenue)}
      sub={`${money(kpis.revenueToday)} today · ${kpis.totalSessions} sessions`}
    />
  </div>
);

const SEVERITY = {
  critical: { Icon: AlertOctagon, label: 'Critical', cls: 'border-[#FECACA] bg-[#FEE2E2]/50', ink: 'text-voltix-danger' },
  warning: { Icon: AlertTriangle, label: 'Warning', cls: 'border-[#FDE68A] bg-[#FEF3C7]/60', ink: 'text-voltix-warning' },
  info: { Icon: Info, label: 'Info', cls: 'border-[#BFDBFE] bg-[#EFF6FF]/60', ink: 'text-voltix-accent' },
} as const;

const ALERT_TYPE_LABEL: Record<DashboardAlert['type'], string> = {
  OUTAGE: 'Outage',
  MAINTENANCE: 'Maintenance',
  CHARGER_FAULT: 'Charger fault',
  FULL_CAPACITY: 'Full capacity',
  SESSION_OVERRUN: 'Session overrun',
  LOW_RATING: 'Driver report',
};

export const AlertsPanel: React.FC<{
  alerts: DashboardAlert[];
  onOpenStation?: (stationId: string) => void;
}> = ({ alerts, onOpenStation }) => {
  const counts = { critical: 0, warning: 0, info: 0 };
  alerts.forEach((a) => counts[a.severity]++);

  return (
    <div className="p-5 rounded-2xl bg-white border border-voltix-border space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-voltix-text flex items-center gap-1.5">
          <BellRing className="w-4 h-4 text-voltix-warning" /> Outages & incidents
        </h3>
        <div className="flex gap-3 text-[11px] font-medium">
          {(Object.keys(SEVERITY) as (keyof typeof SEVERITY)[]).map((s) => {
            const { Icon, label, ink } = SEVERITY[s];
            return (
              <span key={s} className={`inline-flex items-center gap-1 ${ink} tabular-nums`}>
                <Icon className="w-3 h-3" /> {counts[s]} {label}
              </span>
            );
          })}
        </div>
      </div>

      {alerts.length === 0 ? (
        <p className="text-xs text-voltix-primary font-medium py-4 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          All stations operating normally.
        </p>
      ) : (
        <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {alerts.map((a) => {
            const { Icon, label, cls, ink } = SEVERITY[a.severity];
            return (
              <li key={a.id} className={`p-3 rounded-xl border ${cls} flex items-start gap-2.5`}>
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${ink}`} aria-label={label} />
                <div className="flex-1 min-w-0 text-xs">
                  <p className="text-voltix-text font-semibold">
                    {a.stationName}{' '}
                    <span className="text-voltix-dim font-normal">· {ALERT_TYPE_LABEL[a.type]}</span>
                  </p>
                  <p className="text-voltix-muted break-words mt-0.5">{a.message}</p>
                </div>
                {onOpenStation && (
                  <button
                    type="button"
                    onClick={() => onOpenStation(a.stationId)}
                    className="text-xs font-semibold text-voltix-primary hover:underline shrink-0"
                  >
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

export const PerformanceTable: React.FC<{ rows: StationPerformance[] }> = ({ rows }) => {
  const totals = rows.reduce(
    (a, r) => ({
      sessions: a.sessions + r.sessions,
      energy: a.energy + r.energyKwh,
      revenue: a.revenue + r.revenue,
    }),
    { sessions: 0, energy: 0, revenue: 0 }
  );
  return (
    <div className="p-5 rounded-2xl bg-white border border-voltix-border space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-voltix-text">Station performance summary</h3>
        <p className="text-xs text-voltix-dim mt-0.5">
          Revenue and energy delivered per station (cancelled sessions excluded)
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-voltix-dim font-medium border-b border-voltix-border">
              <th className="pb-2.5 text-left">Station</th>
              <th className="pb-2.5 text-left">Status</th>
              <th className="pb-2.5 pl-3 text-right">Sessions</th>
              <th className="pb-2.5 pl-3 text-right">Energy (kWh)</th>
              <th className="pb-2.5 pl-3 text-right">Avg kWh</th>
              <th className="pb-2.5 pl-3 text-right">Revenue</th>
              <th className="pb-2.5 pl-3 text-right">Share</th>
              <th className="pb-2.5 pl-3 text-right">Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-voltix-border tabular-nums">
            {rows.map((r) => (
              <tr key={r.stationId} className="hover:bg-voltix-cardHover/60">
                <td className="py-2.5 pr-2">
                  <p className="font-medium text-voltix-text">{r.name}</p>
                  <p className="text-[11px] text-voltix-dim">{r.city}</p>
                </td>
                <td className="py-2.5">
                  <StatusBadge status={r.status} />
                </td>
                <td className="py-2.5 text-right text-voltix-text">{r.sessions}</td>
                <td className="py-2.5 text-right text-voltix-text">{num(r.energyKwh)}</td>
                <td className="py-2.5 text-right text-voltix-muted">{num(r.avgKwhPerSession)}</td>
                <td className="py-2.5 text-right font-semibold text-voltix-text">{money(r.revenue)}</td>
                <td className="py-2.5 text-right text-voltix-muted">{r.revenueShare}%</td>
                <td className="py-2.5 text-right text-voltix-text">
                  {r.avgRating !== null ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      {r.avgRating}
                    </span>
                  ) : (
                    <span className="text-voltix-dim">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t border-voltix-borderHighlight font-semibold text-voltix-text tabular-nums">
                <td className="pt-2.5" colSpan={2}>
                  Total
                </td>
                <td className="pt-2.5 text-right">{totals.sessions}</td>
                <td className="pt-2.5 text-right">{num(totals.energy)}</td>
                <td className="pt-2.5" />
                <td className="pt-2.5 text-right">{money(totals.revenue)}</td>
                <td className="pt-2.5" colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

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
      const res = await api.get('/admin/reports', {
        params: { period, format: 'csv', tzOffset: tzOffset() },
        responseType: 'blob',
      });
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

  const recent = report
    ? [...report.summary].reverse().filter((r) => r.sessions > 0).slice(0, 8)
    : [];

  return (
    <div className="p-5 rounded-2xl bg-white border border-voltix-border space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-voltix-text flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-voltix-primary" /> Periodic reports
          </h3>
          <p className="text-xs text-voltix-dim mt-0.5">
            {period === 'daily'
              ? 'Last 30 days'
              : period === 'weekly'
              ? 'Last 12 weeks'
              : 'Last 12 months'}
          </p>
        </div>

        <button
          type="button"
          onClick={download}
          disabled={!report}
          className="px-3 py-1.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 transition-colors"
        >
          <Download className="w-3.5 h-3.5" /> CSV
        </button>
      </div>

      <div
        className="flex p-0.5 rounded-lg bg-voltix-surface border border-voltix-border text-xs font-medium"
        role="group"
        aria-label="Report period"
      >
        {(['daily', 'weekly', 'monthly'] as ReportPeriod[]).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={period === p}
            onClick={() => preview(p)}
            className={`flex-1 py-1 rounded-md capitalize transition-colors ${
              period === p
                ? 'bg-white text-voltix-text font-semibold shadow-surface-sm'
                : 'text-voltix-muted hover:text-voltix-text'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {error && <p className="text-xs text-voltix-danger">{error}</p>}

      {report && (
        <>
          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            {[
              ['Sessions', report.totals.sessions.toString()],
              ['Energy', `${num(report.totals.energyKwh)} kWh`],
              ['Revenue', money(report.totals.revenue)],
            ].map(([k, v]) => (
              <div key={k} className="p-2.5 rounded-xl bg-voltix-bg border border-voltix-border">
                <p className="text-[11px] text-voltix-dim">{k}</p>
                <p className="text-xs font-semibold text-voltix-text mt-0.5">{v}</p>
              </div>
            ))}
          </div>

          <table className={`w-full text-xs tabular-nums ${loading ? 'opacity-50' : ''}`}>
            <thead>
              <tr className="text-voltix-dim font-medium border-b border-voltix-border">
                <th className="pb-2 text-left">
                  {period === 'monthly' ? 'Month' : period === 'weekly' ? 'Week of' : 'Day'}
                </th>
                <th className="pb-2 pl-2 text-right">Sessions</th>
                <th className="pb-2 pl-2 text-right">kWh</th>
                <th className="pb-2 pl-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-voltix-border">
              {recent.map((r) => (
                <tr key={r.period}>
                  <td className="py-2 text-voltix-text">{r.period}</td>
                  <td className="py-2 text-right text-voltix-muted">{r.sessions}</td>
                  <td className="py-2 text-right text-voltix-muted">{num(r.energyKwh)}</td>
                  <td className="py-2 text-right font-semibold text-voltix-text">{money(r.revenue)}</td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-voltix-dim">
                    No sessions in this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
};
