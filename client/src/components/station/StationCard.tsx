import React from 'react';
import { Station } from '../../types';
import { Zap, MapPin, ChevronRight } from 'lucide-react';

interface StationCardProps {
  station: Station;
  isSelected?: boolean;
  variant?: 'compact' | 'grid';
  enterIndex?: number;
  onSelect: (station: Station) => void;
  onOpenDetails: (station: Station) => void;
  onQuickCharge?: (station: Station) => void;
  onShowRoute?: (station: Station) => void;
  routeLoading?: boolean;
  routeSummary?: { distanceKm: number; durationMin: number; fallback: boolean } | null;
}

const statusStyle = (status: string, isOpenNow?: boolean) => {
  if (status === 'MAINTENANCE' || status === 'OFFLINE') {
    return { dot: 'bg-voltix-danger', pill: 'bg-[#FEE2E2] text-voltix-danger', label: status === 'MAINTENANCE' ? 'Maintenance' : 'Offline' };
  }
  if (isOpenNow === false) {
    return { dot: 'bg-voltix-danger', pill: 'bg-[#FEE2E2] text-voltix-danger', label: 'Closed' };
  }
  if (status === 'BUSY') {
    return { dot: 'bg-voltix-warning', pill: 'bg-[#FEF3C7] text-voltix-warning', label: 'Busy' };
  }
  return { dot: 'bg-voltix-primary', pill: 'bg-voltix-primarySoft text-voltix-primary', label: 'Available' };
};

const BATTERY_SEGMENTS = 5;

const PlugBatteryMeter: React.FC<{
  freePlugs: number;
  totalPlugs: number;
  status: string;
  isOpenNow?: boolean;
}> = ({ freePlugs, totalPlugs, status, isOpenNow }) => {
  const unavailable = status === 'MAINTENANCE' || status === 'OFFLINE' || isOpenNow === false;
  const ratio = totalPlugs > 0 && !unavailable ? freePlugs / totalPlugs : 0;
  const filledCount =
    unavailable || freePlugs <= 0
      ? 0
      : Math.min(BATTERY_SEGMENTS, Math.max(1, Math.round(ratio * BATTERY_SEGMENTS)));

  const tone =
    unavailable || freePlugs <= 0 || ratio <= 0.2
      ? {
          shell: 'border-[#E8B4B4] bg-[#FEF2F2]',
          cap: 'bg-[#DC2626]',
          filled: 'bg-[#DC2626]',
          empty: 'bg-[#F8D4D4]',
          text: 'text-[#B91C1C]',
        }
      : status === 'BUSY' || ratio <= 0.45
      ? {
          shell: 'border-[#E8C58A] bg-[#FFFBEB]',
          cap: 'bg-[#D97706]',
          filled: 'bg-[#D97706]',
          empty: 'bg-[#FDE6B6]',
          text: 'text-[#9A4A06]',
        }
      : {
          shell: 'border-[#A7D8C1] bg-[#EDF8F2]',
          cap: 'bg-[#0D7A52]',
          filled: 'bg-[#0D7A52]',
          empty: 'bg-[#CDE8DB]',
          text: 'text-[#0A6242]',
        };

  return (
    <div
      className="inline-flex items-center gap-1.5"
      aria-label={`${freePlugs} of ${totalPlugs} plugs free`}
    >
      <span className="inline-flex items-center" aria-hidden="true">
        <span
          className={`solis-plug-seg inline-flex items-center gap-[2px] p-[2px] rounded-[4px] border ${tone.shell}`}
        >
          {Array.from({ length: BATTERY_SEGMENTS }, (_, idx) => {
            const filled = idx < filledCount;
            return (
              <span
                key={idx}
                className={`solis-plug-seg w-[5px] h-[9px] rounded-[1.5px] ${
                  filled ? `${tone.filled} scale-y-100` : `${tone.empty} scale-y-[0.86]`
                }`}
              />
            );
          })}
        </span>
        <span className={`solis-plug-seg w-[2px] h-[5px] rounded-r-[1px] ml-[1px] ${tone.cap}`} />
      </span>
      <span className={`solis-plug-seg font-display text-[12px] font-semibold tracking-[-0.01em] tabular-nums ${tone.text}`}>
        {freePlugs}/{totalPlugs}{' '}
        <span className="font-sans text-[11px] font-medium">free</span>
      </span>
    </div>
  );
};

export const StationCard: React.FC<StationCardProps> = React.memo(function StationCard({
  station,
  isSelected,
  variant = 'grid',
  enterIndex,
  onSelect,
  onOpenDetails,
  onQuickCharge,
  routeSummary = null,
}) {
  const st = statusStyle(station.status, station.isOpenNow);
  const freePlugs =
    station.connectors
      ?.filter((c) => c.status !== 'OUT_OF_SERVICE')
      .reduce((sum, c) => sum + c.availableCount, 0) ?? 0;
  const totalPlugs =
    station.connectors
      ?.filter((c) => c.status !== 'OUT_OF_SERVICE')
      .reduce((sum, c) => sum + c.totalCount, 0) ?? 0;

  if (variant === 'compact') {
    const staggerStyle =
      enterIndex !== undefined
        ? ({ '--stagger-delay': `${Math.min(enterIndex, 6) * 28}ms` } as React.CSSProperties)
        : undefined;

    return (
      <button
        type="button"
        onClick={() => onSelect(station)}
        style={staggerStyle}
        className={`group solis-card-enter w-full text-left px-3.5 py-3 rounded-xl border transition-[background-color,border-color,box-shadow] duration-[160ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isSelected
            ? 'bg-[#E5F4EC] border-[#0D7A52] ring-1 ring-[#0D7A52]/20 shadow-surface-sm'
            : 'bg-white border-[#DCE6E0] hover:border-[#8DC4AA] hover:bg-[#F3FAF6] hover:shadow-surface-sm'
        }`}
      >
        {/* Rank 1: Station Name */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
            <span className="sr-only">{st.label}</span>
            <h3 className="font-display text-[15px] font-bold tracking-[-0.02em] leading-snug text-voltix-text truncate">
              {station.name}
            </h3>
            {st.label !== 'Available' && (
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${st.pill}`}>
                {st.label}
              </span>
            )}
          </div>
          <ChevronRight
            className={`w-4 h-4 shrink-0 transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 motion-reduce:transform-none ${
              isSelected ? 'text-[#0D7A52]' : 'text-[#879D93] group-hover:text-[#0D7A52]'
            }`}
          />
        </div>

        {/* Rank 2 (kW) > Rank 3 (Free Plugs) > Rank 4 (Price) */}
        <div className="mt-2 pl-3.5 flex items-center justify-between gap-2 tabular-nums">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-baseline shrink-0">
              <span className="font-display text-[14px] font-bold tracking-[-0.015em] text-[#095C3D] leading-none">
                {station.maxPower ?? 0}
              </span>
              <span className="font-display text-[10px] font-semibold text-[#2E6B54] ml-0.5 leading-none">
                kW
              </span>
            </span>

            <span
              className={`h-3 w-px shrink-0 ${isSelected ? 'bg-[#B5DACA]' : 'bg-[#DCE6E0]'}`}
              aria-hidden="true"
            />

            <PlugBatteryMeter
              freePlugs={freePlugs}
              totalPlugs={totalPlugs}
              status={station.status}
              isOpenNow={station.isOpenNow}
            />
          </div>

          <span
            className={`font-display text-[11.5px] font-medium tracking-[-0.01em] shrink-0 ${
              isSelected ? 'text-[#2B5345]' : 'text-[#4B6057]'
            }`}
          >
            ${(station.minPrice ?? 0).toFixed(2)}
            <span className="font-sans text-[10.5px] font-normal text-voltix-dim">/kWh</span>
          </span>
        </div>

        {/* Rank 5: Address (+ distance/route metadata when active) */}
        <div className="mt-1.5 pl-3.5 flex items-center justify-between gap-2">
          <p
            className={`font-sans text-[11px] font-normal truncate ${
              isSelected ? 'text-[#3C6657]' : 'text-voltix-dim'
            }`}
          >
            {station.city} · {station.address}
          </p>
          {station.distanceKm !== null && station.distanceKm !== undefined ? (
            <span className="font-display text-[11px] font-semibold tabular-nums text-[#0D7A52] shrink-0">
              {station.distanceKm} km
            </span>
          ) : routeSummary ? (
            <span className="font-display text-[11px] font-semibold tabular-nums text-voltix-accent shrink-0">
              {routeSummary.distanceKm.toFixed(1)} km · {routeSummary.durationMin}m
            </span>
          ) : null}
        </div>
      </button>
    );
  }

  return (
    <div
      onClick={() => onOpenDetails(station)}
      className={`group rounded-xl border transition-colors cursor-pointer overflow-hidden flex flex-col justify-between ${
        isSelected
          ? 'bg-[#E5F4EC] border-[#0D7A52] shadow-surface-sm'
          : 'bg-white border-[#DCE6E0] hover:border-[#9CCBB5]'
      }`}
    >
      <div>
        <div className="relative h-36 bg-voltix-surface overflow-hidden">
          <img
            src={
              station.imageUrl ||
              'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80'
            }
            alt={station.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${st.pill}`}>
              {st.label}
            </span>
          </div>
          {station.distanceKm !== null && station.distanceKm !== undefined && (
            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md font-display text-[11px] font-semibold bg-white/95 text-voltix-text border border-voltix-border tabular-nums">
              {station.distanceKm} km
            </span>
          )}
        </div>

        <div className="p-4 space-y-2">
          {/* Rank 1: Station Name */}
          <h3 className="font-display text-[16px] font-bold tracking-[-0.02em] leading-snug text-voltix-text line-clamp-1 group-hover:text-voltix-primary transition-colors">
            {station.name}
          </h3>

          {/* Rank 2 (kW) > Rank 3 (Free Plugs) > Rank 4 (Price) */}
          <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-baseline">
                <span className="font-display text-[15px] font-bold tracking-[-0.015em] text-[#095C3D] leading-none">
                  {station.maxPower ?? 0}
                </span>
                <span className="font-display text-[11px] font-semibold text-[#2E6B54] ml-0.5 leading-none">
                  kW
                </span>
              </span>
              <span className="h-3.5 w-px bg-[#DCE6E0]" aria-hidden="true" />
              <PlugBatteryMeter
                freePlugs={freePlugs}
                totalPlugs={totalPlugs}
                status={station.status}
                isOpenNow={station.isOpenNow}
              />
            </div>
            <span className="font-display text-[12px] font-medium text-[#4B6057]">
              ${(station.minPrice ?? 0).toFixed(2)}
              <span className="font-sans text-[11px] font-normal text-voltix-dim">/kWh</span>
            </span>
          </div>

          {/* Rank 5: Address */}
          <p className="font-sans text-[11.5px] font-normal text-voltix-dim flex items-center gap-1 line-clamp-1">
            <MapPin className="w-3 h-3 shrink-0" />
            <span>
              {station.address}, {station.city}
            </span>
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {station.connectors?.slice(0, 3).map((conn) => (
              <span
                key={conn.id}
                className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#EDF5F0] text-[#325447] tabular-nums"
              >
                {conn.type.replace('_', ' ')} · {conn.powerKw} kW
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-[#DCE6E0] flex items-center justify-end gap-2 text-xs">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetails(station);
          }}
          className="px-2.5 py-1.5 rounded-lg border border-[#D2E2D8] bg-white text-xs font-medium text-voltix-text hover:bg-[#F2F8F5] transition-colors"
        >
          Details
        </button>

        {onQuickCharge && station.status !== 'MAINTENANCE' && station.status !== 'OFFLINE' && freePlugs > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickCharge(station);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <Zap className="w-3 h-3 fill-white" />
            <span>Charge</span>
          </button>
        )}
      </div>
    </div>
  );
});
