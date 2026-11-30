import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Station } from '../../types';
import { googleMapsDirectionsUrl, shareStationLocation } from '../../utils/shareStation';
import { Navigation, Share2 } from 'lucide-react';

interface StationQuickActionsProps {
  station: Station;
  onShowRoute?: (station: Station) => void;
  routeLoading?: boolean;
  routeSummary?: { distanceKm: number; durationMin: number; fallback: boolean } | null;
  variant?: 'card' | 'popup';
}

export const StationQuickActions: React.FC<StationQuickActionsProps> = ({
  station,
  onShowRoute,
  routeLoading = false,
  routeSummary,
  variant = 'card',
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const compact = variant === 'popup';

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 2400);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleShare = async (event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    const result = await shareStationLocation(station);
    if (result === 'copied') setFeedback('Location link copied!');
    else if (result === 'shared') setFeedback('Location shared!');
    else if (result === 'failed') setFeedback('Could not share this location.');
  };

  const buttonClass = compact
    ? 'w-full px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all'
    : 'w-full px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all';

  return (
    <>
      <div
        className={compact ? 'space-y-1.5' : 'mt-3 space-y-1.5'}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          disabled={!onShowRoute || routeLoading}
          onClick={(event) => {
            event.stopPropagation();
            onShowRoute?.(station);
          }}
          className={`${buttonClass} bg-blue-500/15 text-blue-300 border-blue-400/40 hover:bg-blue-500 hover:text-white disabled:opacity-60 disabled:hover:bg-blue-500/15 disabled:hover:text-blue-300`}
        >
          {routeLoading ? 'Routing…' : 'Show Route'}
        </button>
        <a
          href={googleMapsDirectionsUrl(station.lat, station.lng)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => event.stopPropagation()}
          className={`${buttonClass} bg-voltix-bg text-slate-200 border-voltix-border hover:border-voltix-primary hover:text-white flex items-center justify-center gap-1`}
        >
          <Navigation className="w-3 h-3 shrink-0" />
          <span>Navigate in Google Maps</span>
        </a>
        <button
          type="button"
          onClick={handleShare}
          className={`${buttonClass} bg-voltix-bg text-slate-200 border-voltix-border hover:border-voltix-accent hover:text-white flex items-center justify-center gap-1`}
        >
          <Share2 className="w-3 h-3 shrink-0" />
          <span>Share Location</span>
        </button>
        {routeSummary && (
          <p className="text-[11px] text-blue-300 font-semibold text-center">
            {routeSummary.fallback ? 'Straight-line estimate · ' : ''}
            {routeSummary.distanceKm.toFixed(1)} km · {routeSummary.durationMin} min
          </p>
        )}
      </div>
      {feedback &&
        createPortal(
          <div
            role="status"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[4000] px-4 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-sm font-bold shadow-2xl"
          >
            {feedback}
          </div>,
          document.body,
        )}
    </>
  );
};
