import React from 'react';
import { Station } from '../../types';
import { StationQuickActions } from './StationQuickActions';
import { Zap, MapPin, Star, Navigation, ArrowUpRight } from 'lucide-react';

interface StationCardProps {
  station: Station;
  isSelected?: boolean;
  onSelect: (station: Station) => void;
  onOpenDetails: (station: Station) => void;
  onQuickCharge?: (station: Station) => void;
  onShowRoute?: (station: Station) => void;
  routeLoading?: boolean;
  routeSummary?: { distanceKm: number; durationMin: number; fallback: boolean } | null;
}

export const StationCard: React.FC<StationCardProps> = React.memo(function StationCard({
  station,
  isSelected,
  onSelect,
  onOpenDetails,
  onQuickCharge,
  onShowRoute,
  routeLoading = false,
  routeSummary = null,
}) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'BUSY':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div
      onClick={() => onSelect(station)}
      className={`group relative rounded-2xl bg-voltix-card border transition-[border-color,background-color,box-shadow] duration-200 cursor-pointer overflow-hidden p-4 flex flex-col justify-between ${
        isSelected
          ? 'border-voltix-primary shadow-glow-primary bg-voltix-cardHover ring-1 ring-voltix-primary'
          : 'border-voltix-border hover:border-voltix-borderHighlight hover:bg-voltix-cardHover'
      }`}
    >
      <div>
        {/* Top bar: Image Thumbnail & Status Badge */}
        <div className="relative h-32 -mx-4 -mt-4 mb-3 overflow-hidden bg-slate-900">
          <img
            src={
              station.imageUrl ||
              'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80'
            }
            alt={station.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-voltix-card via-transparent to-transparent" />

          {/* Top Overlays */}
          <div className="absolute top-2.5 left-2.5 flex items-center space-x-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-black/60 ${getStatusBadge(
                station.status
              )}`}
            >
              {station.status}
            </span>
            {station.is24Hours && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/50 text-slate-300 border border-white/10 backdrop-blur-md">
                24/7
              </span>
            )}
          </div>

          {station.distanceKm !== null && station.distanceKm !== undefined && (
            <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-voltix-bg/80 text-voltix-accent border border-voltix-accent/30 backdrop-blur-md flex items-center space-x-1">
              <Navigation className="w-2.5 h-2.5" />
              <span>{station.distanceKm} km</span>
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-voltix-primary">
              {station.operator || 'Voltix Network'}
            </span>
            <div className="flex items-center space-x-1 text-amber-400 text-xs font-bold">
              <Star className="w-3 h-3 fill-amber-400" />
              <span>{station.avgRating || 4.9}</span>
            </div>
          </div>

          <h3 className="text-base font-bold text-slate-100 group-hover:text-voltix-primary transition-colors line-clamp-1">
            {station.name}
          </h3>

          <p className="text-xs text-voltix-dim flex items-center space-x-1 line-clamp-1">
            <MapPin className="w-3 h-3 text-voltix-dim shrink-0" />
            <span>{station.address}, {station.city}</span>
          </p>

          {/* Connectors Pills */}
          <div className="pt-2 flex flex-wrap gap-1.5">
            {station.connectors?.slice(0, 3).map((conn) => (
              <span
                key={conn.id}
                className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-voltix-bg border border-voltix-border text-slate-300 flex items-center space-x-1"
              >
                <Zap className="w-2.5 h-2.5 text-voltix-primary" />
                <span>{conn.type.replace('_', ' ')} • {conn.powerKw}kW</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <StationQuickActions
        station={station}
        onShowRoute={onShowRoute}
        routeLoading={routeLoading}
        routeSummary={routeSummary}
      />

      {/* Footer Info & Actions */}
      <div className="mt-4 pt-3 border-t border-voltix-border/70 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-[10px] text-voltix-dim uppercase font-semibold">Pricing</span>
          <span className="text-xs font-bold text-slate-200">
            ${station.minPrice || 0.28} <span className="text-[10px] text-voltix-dim">/ kWh</span>
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(station);
            }}
            className="px-3 py-1.5 rounded-lg bg-voltix-bg hover:bg-voltix-border border border-voltix-border text-xs font-semibold text-slate-300 flex items-center space-x-1 transition-all"
          >
            <span>Details</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
          
          {onQuickCharge && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onQuickCharge(station);
              }}
              className="px-3 py-1.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-bold shadow-glow-primary transition-all flex items-center space-x-1"
            >
              <Zap className="w-3 h-3 fill-voltix-bg" />
              <span>Charge</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
