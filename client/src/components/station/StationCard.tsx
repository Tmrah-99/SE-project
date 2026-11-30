import React from 'react';
import { Station } from '../../types';
import { Zap, MapPin, ChevronRight } from 'lucide-react';

interface StationCardProps {
  station: Station;
  isSelected?: boolean;
  variant?: 'compact' | 'grid';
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

export const StationCard: React.FC<StationCardProps> = React.memo(function StationCard({
  station,
  isSelected,
  variant = 'grid',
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
    return (
      <button
        type="button"
        onClick={() => onSelect(station)}
        className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors ${
          isSelected
            ? 'bg-voltix-primarySoft/50 border-voltix-primary'
            : 'bg-white border-voltix-border hover:border-voltix-borderHighlight hover:bg-voltix-cardHover/60'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
              <span className="sr-only">{st.label}</span>
              <h3 className="text-[13px] font-semibold text-voltix-text truncate">{station.name}</h3>
              {st.label !== 'Available' && (
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${st.pill}`}>
                  {st.label}
                </span>
              )}
            </div>
            <p className="text-xs text-voltix-dim truncate mt-0.5 pl-4">
              {station.city} · {station.address}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-voltix-dim shrink-0 mt-0.5" />
        </div>

        <div className="mt-2.5 pl-4 flex items-center justify-between text-xs text-voltix-muted tabular-nums">
          <div className="flex items-center gap-3">
            <span className="font-medium text-voltix-text">{station.maxPower ?? 0} kW</span>
            <span>${(station.minPrice ?? 0).toFixed(2)}/kWh</span>
            <span>
              {freePlugs}/{totalPlugs} free
            </span>
          </div>
          {station.distanceKm !== null && station.distanceKm !== undefined ? (
            <span className="text-[11px] font-medium text-voltix-primary">{station.distanceKm} km</span>
          ) : routeSummary ? (
            <span className="text-[11px] font-medium text-voltix-accent">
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
      className={`group rounded-xl bg-white border transition-colors cursor-pointer overflow-hidden flex flex-col justify-between ${
        isSelected
          ? 'border-voltix-primary shadow-surface-sm'
          : 'border-voltix-border hover:border-voltix-borderHighlight'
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
            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/95 text-voltix-text border border-voltix-border tabular-nums">
              {station.distanceKm} km
            </span>
          )}
        </div>

        <div className="p-4 space-y-2">
          <div>
            <h3 className="text-sm font-semibold text-voltix-text line-clamp-1 group-hover:text-voltix-primary transition-colors">
              {station.name}
            </h3>
            <p className="text-xs text-voltix-dim flex items-center gap-1 mt-0.5 line-clamp-1">
              <MapPin className="w-3 h-3 shrink-0" />
              <span>
                {station.address}, {station.city}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {station.connectors?.slice(0, 3).map((conn) => (
              <span
                key={conn.id}
                className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-voltix-surface text-voltix-muted tabular-nums"
              >
                {conn.type.replace('_', ' ')} · {conn.powerKw} kW
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-voltix-border flex items-center justify-between text-xs">
        <div className="tabular-nums">
          <span className="font-semibold text-voltix-text">${(station.minPrice ?? 0).toFixed(2)}</span>
          <span className="text-voltix-dim"> / kWh · {freePlugs} free</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(station);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-voltix-border text-xs font-medium text-voltix-text hover:bg-voltix-cardHover transition-colors"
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
    </div>
  );
});
