import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, Gauge } from 'lucide-react';
import { HourlyBucket, StationOccupancy } from '../../../types';
import { StatusBadge } from '../StatusBadge';

// Single-series charts: one hue, no legend (the title names the series).
const BAR = '#10B981'; // voltix primary
const BAR_DIM = '#10B98159';
const GRID = '#1A2438';

const fmtHour = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** Peak-hour utilisation: sessions (or energy) per local hour of day. */
export const PeakHourChart: React.FC<{ buckets: HourlyBucket[]; peakHour: number | null }> = ({ buckets, peakHour }) => {
  const [metric, setMetric] = useState<'sessions' | 'energyKwh'>('sessions');
  const [hover, setHover] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);

  // Size the plot to its container so text stays at its real pixel size.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(320, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = 220;
  const pad = { top: 22, right: 8, bottom: 26, left: 34 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const values = buckets.map((b) => b[metric]);
  const rawMax = Math.max(...values, 0);
  const max = rawMax === 0 ? 1 : metric === 'sessions' ? Math.max(1, Math.ceil(rawMax)) : Math.ceil(rawMax / 10) * 10 || 1;
  const slot = innerW / 24;
  const barW = Math.min(slot - 2, 28); // thin bars, >= 2px gap between neighbours
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const ticks = [0, max / 2, max];
  const unit = metric === 'sessions' ? 'sessions' : 'kWh';
  const hovered = hover !== null ? buckets[hover] : null;

  return (
    <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-voltix-primary" /> Peak-hour utilisation
          </h3>
          <p className="text-[11px] text-voltix-dim">
            {metric === 'sessions' ? 'Charging sessions active in each hour of the day' : 'Energy delivered in each hour of the day'} (all recorded sessions)
            {peakHour !== null && <> · Peak <span className="text-white font-bold">{fmtHour(peakHour)}</span></>}
          </p>
        </div>
        <div className="flex p-0.5 rounded-xl bg-voltix-bg border border-voltix-border text-[11px] font-bold" role="group" aria-label="Chart metric">
          {(['sessions', 'energyKwh'] as const).map((m) => (
            <button
              key={m}
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
              className={`px-3 py-1 rounded-lg ${metric === m ? 'bg-voltix-cardHover text-white' : 'text-voltix-dim hover:text-white'}`}
            >
              {m === 'sessions' ? 'Sessions' : 'Energy'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative" ref={wrapRef}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="img" aria-label={`Bar chart of ${unit} per hour of day`} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text x={pad.left - 6} y={y(t) + 3} textAnchor="end" className="fill-slate-500" fontSize={10}>
                {Number.isInteger(t) ? t : t.toFixed(1)}
              </text>
            </g>
          ))}
          {buckets.map((b, i) => {
            const v = b[metric];
            const x = pad.left + i * slot + (slot - barW) / 2;
            const top = y(v);
            const h = pad.top + innerH - top;
            const r = Math.min(4, barW / 2, h);
            const isPeak = b.hour === peakHour;
            return (
              <g key={b.hour}>
                {h > 0 && (
                  <path
                    d={`M${x},${top + h} L${x},${top + r} Q${x},${top} ${x + r},${top} L${x + barW - r},${top} Q${x + barW},${top} ${x + barW},${top + r} L${x + barW},${top + h} Z`}
                    fill={hover === null || hover === i ? BAR : BAR_DIM}
                  />
                )}
                {isPeak && v > 0 && (
                  <text x={x + barW / 2} y={top - 6} textAnchor="middle" fontSize={10} fontWeight={700} className="fill-slate-200">
                    {metric === 'sessions' ? v : v.toFixed(0)}
                  </text>
                )}
                {i % 3 === 0 && (
                  <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize={10} className="fill-slate-500">
                    {String(b.hour).padStart(2, '0')}
                  </text>
                )}
                {/* Hit target: full column, larger than the mark */}
                <rect x={pad.left + i * slot} y={pad.top} width={slot} height={innerH} fill="transparent" onMouseEnter={() => setHover(i)} />
              </g>
            );
          })}
        </svg>

        {hovered && hover !== null && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2.5 py-1.5 rounded-lg bg-voltix-bg border border-voltix-border text-[11px] text-slate-200 shadow-glow-card whitespace-nowrap"
            style={{ left: `${((pad.left + hover * slot + slot / 2) / W) * 100}%`, top: `${(y(hovered[metric]) / H) * 100}%` }}
          >
            <p className="font-bold text-white">{fmtHour(hovered.hour)}–{fmtHour((hovered.hour + 1) % 24)}</p>
            <p>{hovered.sessions} sessions · {hovered.energyKwh} kWh</p>
          </div>
        )}
      </div>
    </div>
  );
};

/** Live occupancy per station: share of in-service plugs currently in use. */
export const OccupancyChart: React.FC<{ rows: StationOccupancy[] }> = ({ rows }) => (
  <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
    <div>
      <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
        <Gauge className="w-4 h-4 text-voltix-primary" /> Station occupancy
      </h3>
      <p className="text-[11px] text-voltix-dim">Plugs in use right now, as a share of in-service plugs</p>
    </div>
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.stationId} className="group" title={`${r.occupiedPlugs} in use · ${r.availablePlugs} free${r.outOfServicePlugs ? ` · ${r.outOfServicePlugs} out of service` : ''}`}>
          <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
            <span className="text-slate-200 font-semibold truncate">{r.name}</span>
            <span className="flex items-center gap-2 shrink-0">
              {(r.status === 'MAINTENANCE' || r.status === 'OFFLINE') && <StatusBadge status={r.status} />}
              <span className="text-white font-bold tabular-nums w-20 text-right">
                {r.occupancyRate}% <span className="text-voltix-dim font-normal">({r.occupiedPlugs}/{r.totalPlugs})</span>
              </span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-voltix-bg overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.occupancyRate} aria-label={`${r.name} occupancy`}>
            <div className="h-full rounded-full transition-all group-hover:brightness-125" style={{ width: `${r.occupancyRate}%`, background: BAR }} />
          </div>
        </li>
      ))}
      {rows.length === 0 && <li className="text-xs text-voltix-dim">No stations yet.</li>}
    </ul>
  </div>
);
