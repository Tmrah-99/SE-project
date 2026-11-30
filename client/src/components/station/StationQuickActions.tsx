import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Station } from '../../types';
import { googleMapsDirectionsUrl, shareStationLocation } from '../../utils/shareStation';
import { Navigation, Route, Share2 } from 'lucide-react';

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
    if (result === 'copied') setFeedback('Station coordinates copied');
    else if (result === 'shared') setFeedback('Station location shared');
    else if (result === 'failed') setFeedback('Could not copy station location');
  };

  return (
    <>
      <div
        className={compact ? 'space-y-1.5' : 'space-y-2'}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={!onShowRoute || routeLoading}
            onClick={(event) => {
              event.stopPropagation();
              onShowRoute?.(station);
            }}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#EFF6FF] text-voltix-accent border border-[#BFDBFE] hover:bg-[#DBEAFE] disabled:opacity-50 flex items-center justify-center gap-1 transition-colors"
          >
            <Route className="w-3.5 h-3.5 shrink-0" />
            <span>{routeLoading ? 'Routing...' : 'Route'}</span>
          </button>

          <a
            href={googleMapsDirectionsUrl(station.lat, station.lng)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-voltix-bg text-voltix-text border border-voltix-border hover:border-voltix-borderHighlight hover:bg-voltix-cardHover flex items-center justify-center gap-1 transition-colors"
          >
            <Navigation className="w-3.5 h-3.5 shrink-0 text-voltix-muted" />
            <span>Maps</span>
          </a>

          <button
            type="button"
            onClick={handleShare}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-voltix-bg text-voltix-text border border-voltix-border hover:border-voltix-borderHighlight hover:bg-voltix-cardHover flex items-center justify-center gap-1 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0 text-voltix-muted" />
            <span>Share</span>
          </button>
        </div>

        {routeSummary && (
          <p className="text-[11px] text-voltix-accent font-medium tabular-nums">
            {routeSummary.fallback ? 'Straight-line estimate · ' : 'Driving route · '}
            {routeSummary.distanceKm.toFixed(1)} km · {routeSummary.durationMin} min
          </p>
        )}
      </div>

      {feedback &&
        createPortal(
          <div
            role="status"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[4000] px-4 py-2 rounded-lg bg-voltix-text text-white text-xs font-medium shadow-surface-lg"
          >
            {feedback}
          </div>,
          document.body,
        )}
    </>
  );
};
